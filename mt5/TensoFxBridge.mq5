
//+------------------------------------------------------------------+
//|                                              TensoFxBridge.mq5   |
//|                         TensoFx EURUSD History and Live Bridge   |
//|                                                                  |
//|  One-time database-verified history backfill, followed by live   |
//|  incremental market-data updates.                                |
//+------------------------------------------------------------------+
#property copyright "TensoFx Project"
#property version   "3.10"
#property strict

input string InpSymbol = "EURUSD";

input string InpLiveEndpoint =
   "https://tensofx-v4.tensonnthambo35.workers.dev/api/market-data";

input string InpHistoryEndpoint =
   "https://tensofx-v4.tensonnthambo35.workers.dev/api/history-candles";

input string InpCandleEndpoint =
   "https://tensofx-v4.tensonnthambo35.workers.dev/api/candles";

input string InpApiKey = "";

input int InpIntervalSeconds = 5;
input int InpTimeoutMs = 20000;

#define MAX_TIMEFRAMES 5
#define MAX_HISTORY_BATCH 500
#define MAX_RETRIEVAL 2000

ENUM_TIMEFRAMES Timeframes[MAX_TIMEFRAMES] =
{
   PERIOD_M5,
   PERIOD_M15,
   PERIOD_H1,
   PERIOD_H4,
   PERIOD_D1
};

int TargetBars[MAX_TIMEFRAMES] =
{
   2000,
   2000,
   1500,
   1000,
   1000
};

datetime LastSentTime[MAX_TIMEFRAMES];

bool SeriesVerified[MAX_TIMEFRAMES];

bool BackfillComplete = false;

int NextBackfillIndex = 0;

long ServerUtcOffsetSeconds = 0;

//+------------------------------------------------------------------+
//| Timeframe name                                                   |
//+------------------------------------------------------------------+
string TimeframeName(ENUM_TIMEFRAMES timeframe)
{
   switch(timeframe)
   {
      case PERIOD_M5:  return "M5";
      case PERIOD_M15: return "M15";
      case PERIOD_H1:  return "H1";
      case PERIOD_H4:  return "H4";
      case PERIOD_D1:  return "D1";
   }

   return "";
}

//+------------------------------------------------------------------+
//| Calculate broker UTC offset                                      |
//+------------------------------------------------------------------+
long GetServerUtcOffset()
{
   datetime serverNow = TimeTradeServer();
   datetime utcNow = TimeGMT();

   if(serverNow <= 0 || utcNow <= 0)
      return 0;

   long rawOffset = (long)(serverNow - utcNow);

   return (long)MathRound((double)rawOffset / 900.0) * 900;
}

//+------------------------------------------------------------------+
//| Convert broker server time to UTC                                |
//+------------------------------------------------------------------+
datetime ServerTimeToUTC(datetime serverTime)
{
   return serverTime - (datetime)ServerUtcOffsetSeconds;
}

//+------------------------------------------------------------------+
//| Convert a candle into JSON                                       |
//+------------------------------------------------------------------+
string CandleToJson(MqlRates &rate)
{
   datetime utcTime = ServerTimeToUTC(rate.time);

   return
      "{\"time\":" +
      IntegerToString((long)utcTime) +

      ",\"open\":" +
      DoubleToString(rate.open, 10) +

      ",\"high\":" +
      DoubleToString(rate.high, 10) +

      ",\"low\":" +
      DoubleToString(rate.low, 10) +

      ",\"close\":" +
      DoubleToString(rate.close, 10) +

      ",\"tick_volume\":" +
      IntegerToString((long)rate.tick_volume) +

      ",\"spread\":" +
      IntegerToString(rate.spread) +

      ",\"real_volume\":" +
      IntegerToString((long)rate.real_volume) +

      "}";
}

//+------------------------------------------------------------------+
//| Send JSON POST request                                           |
//+------------------------------------------------------------------+
bool PostJson(
   string endpoint,
   string payload,
   string &responseText
)
{
   char request[];
   char response[];

   string responseHeaders;

   responseText = "";

   int converted = StringToCharArray(
      payload,
      request,
      0,
      WHOLE_ARRAY,
      CP_UTF8
   );

   if(converted <= 1)
   {
      Print("JSON conversion failed.");
      return false;
   }

   ArrayResize(request, converted - 1);

   string headers =
      "Content-Type: application/json\r\n" +
      "Authorization: Bearer " + InpApiKey + "\r\n";

   ResetLastError();

   int result = WebRequest(
      "POST",
      endpoint,
      headers,
      InpTimeoutMs,
      request,
      response,
      responseHeaders
   );

   if(result == -1)
   {
      Print(
         "POST request failed. Error: ",
         GetLastError()
      );

      return false;
   }

   responseText = CharArrayToString(
      response,
      0,
      -1,
      CP_UTF8
   );

   Print(
      "HTTP POST ",
      result,
      " | ",
      responseText
   );

   return (
      result == 200 &&
      StringFind(responseText, "\"error\"") < 0
   );
}

//+------------------------------------------------------------------+
//| Retrieve stored candle timestamps from the database              |
//+------------------------------------------------------------------+
bool GetStoredTimes(
   string symbol,
   string timeframe,
   long &storedTimes[]
)
{
   ArrayResize(storedTimes, 0);

   string endpoint =
      InpCandleEndpoint +
      "?symbol=" + symbol +
      "&timeframe=" + timeframe +
      "&limit=" + IntegerToString(MAX_RETRIEVAL);

   char request[];
   char response[];

   ArrayResize(request, 0);

   string responseHeaders;

   ResetLastError();

   int result = WebRequest(
      "GET",
      endpoint,
      "",
      InpTimeoutMs,
      request,
      response,
      responseHeaders
   );

   if(result != 200)
   {
      Print(
         "Database history check failed for ",
         timeframe,
         ". HTTP: ",
         result,
         " | Error: ",
         GetLastError()
      );

      return false;
   }

   string responseText = CharArrayToString(
      response,
      0,
      -1,
      CP_UTF8
   );

   int barsPosition = StringFind(
      responseText,
      "\"bars\":["
   );

   if(barsPosition < 0)
   {
      Print(
         "Database response has no bars array for ",
         timeframe
      );

      return false;
   }

   int searchPosition = barsPosition + 8;

   while(true)
   {
      int timePosition = StringFind(
         responseText,
         "\"time\":",
         searchPosition
      );

      if(timePosition < 0)
         break;

      int valueStart = timePosition + 7;

      int commaPosition = StringFind(
         responseText,
         ",",
         valueStart
      );

      int objectEnd = StringFind(
         responseText,
         "}",
         valueStart
      );

      if(objectEnd < 0)
         break;

      int valueEnd = objectEnd;

      if(
         commaPosition >= 0 &&
         commaPosition < objectEnd
      )
      {
         valueEnd = commaPosition;
      }

      string timeText = StringSubstr(
         responseText,
         valueStart,
         valueEnd - valueStart
      );

      long storedTime = (long)StringToInteger(timeText);

      if(storedTime > 0)
      {
         int newSize = ArraySize(storedTimes) + 1;

         if(ArrayResize(storedTimes, newSize) != newSize)
            return false;

         storedTimes[newSize - 1] = storedTime;
      }

      searchPosition = objectEnd + 1;
   }

   return true;
}

//+------------------------------------------------------------------+
//| Check whether a timestamp already exists                         |
//+------------------------------------------------------------------+
bool TimeExists(
   long timestamp,
   long &storedTimes[]
)
{
   int count = ArraySize(storedTimes);

   for(int i = 0; i < count; i++)
   {
      if(storedTimes[i] == timestamp)
         return true;
   }

   return false;
}

//+------------------------------------------------------------------+
//| Upload one history batch                                         |
//+------------------------------------------------------------------+
bool UploadHistoryBatch(
   ENUM_TIMEFRAMES timeframe,
   MqlRates &rates[],
   long &storedTimes[],
   int copied
)
{
   string timeframeLabel = TimeframeName(timeframe);

   string barsJson = "";

   int batchCount = 0;

   for(int i = 0; i < copied; i++)
   {
      long utcTime = (long)ServerTimeToUTC(rates[i].time);

      if(TimeExists(utcTime, storedTimes))
         continue;

      if(batchCount >= MAX_HISTORY_BATCH)
         break;

      if(batchCount > 0)
         barsJson += ",";

      barsJson += CandleToJson(rates[i]);

      batchCount++;
   }

   if(batchCount == 0)
      return true;

   string group =
      "{\"symbol\":\"" + InpSymbol +
      "\",\"timeframe\":\"" + timeframeLabel +
      "\",\"bars\":[" + barsJson + "]}";

   string payload =
      "{\"source\":\"TensoFxBridgeBackfill\"," +
      "\"candles\":[" + group + "]}";

   string responseText;

   bool uploaded = PostJson(
      InpHistoryEndpoint,
      payload,
      responseText
   );

   if(
      !uploaded ||
      StringFind(responseText, "\"status\":\"history_saved\"") < 0
   )
   {
      Print(
         "History batch not confirmed for ",
         timeframeLabel,
         ". It will be checked and retried."
      );

      return false;
   }

   Print(
      "History batch accepted: ",
      timeframeLabel,
      " | Bars submitted: ",
      batchCount,
      " | Database will be checked again."
   );

   return true;
}

//+------------------------------------------------------------------+
//| Verify and backfill one timeframe                                |
//+------------------------------------------------------------------+
bool ProcessBackfillTimeframe(int index)
{
   ENUM_TIMEFRAMES timeframe = Timeframes[index];

   string timeframeLabel = TimeframeName(timeframe);

   int target = TargetBars[index];

   MqlRates rates[];

   ArraySetAsSeries(rates, false);

   ResetLastError();

   int copied = CopyRates(
      InpSymbol,
      timeframe,
      0,
      target,
      rates
   );

   if(copied != target)
   {
      Print(
         "Waiting for complete MT5 history: ",
         timeframeLabel,
         " | Available: ",
         copied,
         " | Required: ",
         target,
         " | Error: ",
         GetLastError()
      );

      return false;
   }

   long storedTimes[];

   if(
      !GetStoredTimes(
         InpSymbol,
         timeframeLabel,
         storedTimes
      )
   )
   {
      Print(
         "Could not verify database history for ",
         timeframeLabel,
         ". Retrying."
      );

      return false;
   }

   int storedCount = ArraySize(storedTimes);

   int missingCount = 0;

   for(int i = 0; i < copied; i++)
   {
      long expectedTime =
         (long)ServerTimeToUTC(rates[i].time);

      if(!TimeExists(expectedTime, storedTimes))
         missingCount++;
   }

   if(missingCount > 0)
   {
      Print(
         "Backfill required: ",
         timeframeLabel,
         " | Missing candles: ",
         missingCount,
         " | Stored timestamps returned: ",
         storedCount
      );

      UploadHistoryBatch(
         timeframe,
         rates,
         storedTimes,
         copied
      );

      // Do not mark complete here.
      // The next check must confirm the uploaded timestamps.
      return false;
   }

   LastSentTime[index] = rates[copied - 1].time;

   SeriesVerified[index] = true;

   Print(
      "DATABASE HISTORY VERIFIED: ",
      timeframeLabel,
      " | Required candles: ",
      target,
      " | All expected timestamps found."
   );

   return true;
}

//+------------------------------------------------------------------+
//| Check whether every timeframe has been verified                  |
//+------------------------------------------------------------------+
bool AllSeriesVerified()
{
   for(int i = 0; i < MAX_TIMEFRAMES; i++)
   {
      if(!SeriesVerified[i])
         return false;
   }

   return true;
}

//+------------------------------------------------------------------+
//| Build incremental candle group                                   |
//+------------------------------------------------------------------+
bool BuildLiveCandleGroup(
   int index,
   string &group,
   datetime &pendingTime
)
{
   group = "";
   pendingTime = 0;

   ENUM_TIMEFRAMES timeframe = Timeframes[index];

   datetime lastTime = LastSentTime[index];

   if(lastTime <= 0)
      return false;

   MqlRates rates[];

   ArraySetAsSeries(rates, false);

   int copied = CopyRates(
      InpSymbol,
      timeframe,
      lastTime,
      TimeCurrent(),
      rates
   );

   if(copied <= 0)
      return false;

   int barsToSend = MathMin(
      copied,
      MAX_HISTORY_BATCH
   );

   string barsJson = "";

   int added = 0;

   for(int i = 0; i < barsToSend; i++)
   {
      if(added > 0)
         barsJson += ",";

      barsJson += CandleToJson(rates[i]);

      added++;
   }

   if(added == 0)
      return false;

   pendingTime = rates[barsToSend - 1].time;

   group =
      "{\"symbol\":\"" + InpSymbol +
      "\",\"timeframe\":\"" +
      TimeframeName(timeframe) +
      "\",\"bars\":[" + barsJson + "]}";

   return true;
}

//+------------------------------------------------------------------+
//| Send live prices and incremental candles                         |
//+------------------------------------------------------------------+
void SendLiveUpdate()
{
   MqlTick tick;

   if(!SymbolInfoTick(InpSymbol, tick))
   {
      Print("Unable to retrieve current EURUSD tick.");
      return;
   }

   if(tick.bid <= 0 || tick.ask <= tick.bid)
   {
      Print("Invalid EURUSD bid/ask values.");
      return;
   }

   int digits = (int)SymbolInfoInteger(
      InpSymbol,
      SYMBOL_DIGITS
   );

   double point = SymbolInfoDouble(
      InpSymbol,
      SYMBOL_POINT
   );

   if(point <= 0)
      return;

   double spread = (tick.ask - tick.bid) / point;

   datetime utcTickTime = ServerTimeToUTC(tick.time);

   string priceJson =
      "{\"symbol\":\"" + InpSymbol +
      "\",\"bid\":" + DoubleToString(tick.bid, digits) +
      ",\"ask\":" + DoubleToString(tick.ask, digits) +
      ",\"spread_points\":" + DoubleToString(spread, 1) +
      ",\"digits\":" + IntegerToString(digits) +
      ",\"tick_time\":" + IntegerToString((long)utcTickTime) +
      "}";

   string candlePayload = "";

   int candleGroups = 0;

   bool pending[MAX_TIMEFRAMES];

   datetime pendingTimes[MAX_TIMEFRAMES];

   for(int i = 0; i < MAX_TIMEFRAMES; i++)
   {
      pending[i] = false;
      pendingTimes[i] = 0;

      string group;
      datetime newTime = 0;

      if(
         !BuildLiveCandleGroup(
            i,
            group,
            newTime
         )
      )
      {
         continue;
      }

      if(candleGroups > 0)
         candlePayload += ",";

      candlePayload += group;

      candleGroups++;

      pending[i] = true;
      pendingTimes[i] = newTime;
   }

   string payload =
      "{\"source\":\"TensoFxBridge\"," +
      "\"timestamp\":\"" +
      TimeToString(
         TimeGMT(),
         TIME_DATE | TIME_SECONDS
      ) +
      "\"," +
      "\"prices\":[" + priceJson + "]," +
      "\"candles\":[" + candlePayload + "]}";

   string responseText;

   bool uploaded = PostJson(
      InpLiveEndpoint,
      payload,
      responseText
   );

   if(
      uploaded &&
      StringFind(responseText, "\"status\":\"saved\"") >= 0
   )
   {
      for(int i = 0; i < MAX_TIMEFRAMES; i++)
      {
         if(pending[i])
            LastSentTime[i] = pendingTimes[i];
      }

      Print(
         "LIVE UPDATE SUCCESSFUL | EURUSD | Candle groups: ",
         candleGroups
      );
   }
   else
   {
      Print(
         "Live update not confirmed. Candle timestamps retained."
      );
   }
}

//+------------------------------------------------------------------+
//| Initialization                                                   |
//+------------------------------------------------------------------+
int OnInit()
{
   Print("TensoFxBridge v3.10 initializing...");

   if(InpSymbol != "EURUSD")
   {
      Print("This initial release supports EURUSD only.");
      return INIT_PARAMETERS_INCORRECT;
   }

   if(InpIntervalSeconds < 5)
   {
      Print("Update interval must be at least 5 seconds.");
      return INIT_PARAMETERS_INCORRECT;
   }

   if(InpTimeoutMs < 5000)
   {
      Print("Request timeout must be at least 5000 milliseconds.");
      return INIT_PARAMETERS_INCORRECT;
   }

   if(StringLen(InpApiKey) < 20)
   {
      Print("Configure the API key privately in MT5 inputs.");
      return INIT_PARAMETERS_INCORRECT;
   }

   if(!SymbolSelect(InpSymbol, true))
   {
      Print("Could not select EURUSD in Market Watch.");
      return INIT_FAILED;
   }

   ServerUtcOffsetSeconds = GetServerUtcOffset();

   for(int i = 0; i < MAX_TIMEFRAMES; i++)
   {
      SeriesVerified[i] = false;
      LastSentTime[i] = 0;
   }

   if(!EventSetTimer(InpIntervalSeconds))
   {
      Print(
         "Timer initialization failed: ",
         GetLastError()
      );

      return INIT_FAILED;
   }

   Print("Bridge initialized.");
   Print("Instrument: EURUSD");
   Print("Timeframes: M5, M15, H1, H4, D1");
   Print("Historical target: 7,500 candles.");
   Print("Backfill source of truth: MARKET_DB.");
   Print("Historical endpoint: history-candles.");
   Print("Live endpoint: market-data.");
   Print(
      "Current broker UTC offset: ",
      ServerUtcOffsetSeconds / 3600.0,
      " hours."
   );

   Print(
      "Starting database verification before any live upload."
   );

   return INIT_SUCCEEDED;
}

//+------------------------------------------------------------------+
//| Timer                                                            |
//+------------------------------------------------------------------+
void OnTimer()
{
   if(!BackfillComplete)
   {
      int checkedIndex = 0;
      bool foundUnverified = false;

      for(int attempt = 0; attempt < MAX_TIMEFRAMES; attempt++)
      {
         int index =
            (NextBackfillIndex + attempt) % MAX_TIMEFRAMES;

         if(!SeriesVerified[index])
         {
            checkedIndex = index;
            foundUnverified = true;
            break;
         }
      }

      if(foundUnverified)
      {
         ProcessBackfillTimeframe(checkedIndex);

         NextBackfillIndex =
            (checkedIndex + 1) % MAX_TIMEFRAMES;
      }

      if(AllSeriesVerified())
      {
         BackfillComplete = true;

         Print("==========================================");
         Print("ONE-TIME HISTORICAL BACKFILL VERIFIED.");
         Print("All five EURUSD timeframes are complete.");
         Print("No further historical import is required.");
         Print("Switching to incremental live updates.");
         Print("==========================================");
      }

      return;
   }

   SendLiveUpdate();
}

//+------------------------------------------------------------------+
//| Deinitialization                                                 |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   EventKillTimer();

   Print("TensoFxBridge stopped.");
}
//+------------------------------------------------------------------+
