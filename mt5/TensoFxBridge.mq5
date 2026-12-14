
//+------------------------------------------------------------------+
//|                                              TensoFxBridge.mq5   |
//|                                                    TensoFx       |
//|       Read-only MT5 price and incremental OHLC data bridge       |
//+------------------------------------------------------------------+
#property copyright "TensoFx Project"
#property version   "2.12"
#property strict

input string InpEndpoint =
   "https://tensofx-v4.tensonnthambo35.workers.dev/api/market-data";

input string InpApiKey = "";

input string InpSymbols =
   "EURUSD";

input int InpIntervalSeconds = 5;

input int InpHistoryBars = 250;

input int InpTimeoutMs = 15000;

#define MAX_SYMBOLS 1
#define MAX_TIMEFRAMES 5

ENUM_TIMEFRAMES Timeframes[MAX_TIMEFRAMES] =
{
   PERIOD_M5,
   PERIOD_M15,
   PERIOD_H1,
   PERIOD_H4,
   PERIOD_D1
};

datetime LastSentTime[MAX_SYMBOLS][MAX_TIMEFRAMES];

long ServerUtcOffsetSeconds = 0;

//+------------------------------------------------------------------+
//| Calculate broker server UTC offset                               |
//+------------------------------------------------------------------+
long GetServerUtcOffset()
{
   datetime serverNow = TimeTradeServer();
   datetime utcNow = TimeGMT();

   if(serverNow <= 0 || utcNow <= 0)
   {
      serverNow = TimeCurrent();
   }

   long rawOffset = (long)(serverNow - utcNow);

   long roundedOffset =
      (long)MathRound((double)rawOffset / 900.0) * 900;

   return roundedOffset;
}

//+------------------------------------------------------------------+
//| Convert broker server time to UTC                                |
//+------------------------------------------------------------------+
datetime ServerTimeToUTC(datetime serverTime)
{
   return serverTime - (datetime)ServerUtcOffsetSeconds;
}

//+------------------------------------------------------------------+
//| Convert timeframe to API label                                   |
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
//| Initialization                                                   |
//+------------------------------------------------------------------+
int OnInit()
{
   Print("TensoFxBridge v2.12 initializing...");

   if(InpIntervalSeconds < 5)
   {
      Print("Update interval must be at least 5 seconds.");
      return INIT_PARAMETERS_INCORRECT;
   }

   if(InpHistoryBars < 50 || InpHistoryBars > 250)
   {
      Print("Historical bars must be between 50 and 250.");
      return INIT_PARAMETERS_INCORRECT;
   }

   if(StringLen(InpApiKey) < 20)
   {
      Print("Configure the API key privately in MT5 inputs.");
      return INIT_PARAMETERS_INCORRECT;
   }

   if(!EventSetTimer(InpIntervalSeconds))
   {
      Print("Timer initialization failed: ", GetLastError());
      return INIT_FAILED;
   }

   Print("TensoFxBridge initialized.");
   Print("Upload interval: ", InpIntervalSeconds, " seconds");
   Print("Historical bars per series: ", InpHistoryBars);
   Print("Active instrument: EURUSD");
   Print("Active timeframes: M5, M15, H1, H4, D1");

   return INIT_SUCCEEDED;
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
//| Build candle group for one symbol and timeframe                  |
//+------------------------------------------------------------------+
bool BuildCandleGroup(
   string symbol,
   int symbolIndex,
   int timeframeIndex,
   string &output,
   datetime &pendingTime
)
{
   ENUM_TIMEFRAMES timeframe = Timeframes[timeframeIndex];

   MqlRates rates[];

   ArraySetAsSeries(rates, false);

   output = "";
   pendingTime = 0;

   int copied = 0;

   datetime lastTime =
      LastSentTime[symbolIndex][timeframeIndex];

   ResetLastError();

   // Initial upload: require the complete requested history.
   if(lastTime == 0)
   {
      copied = CopyRates(
         symbol,
         timeframe,
         0,
         InpHistoryBars,
         rates
      );

      if(copied != InpHistoryBars)
      {
         int errorCode = GetLastError();

         Print(
            "INITIAL HISTORY INCOMPLETE: ",
            symbol,
            " ",
            TimeframeName(timeframe),
            " | Received: ",
            copied,
            " | Expected: ",
            InpHistoryBars,
            " | Error: ",
            errorCode,
            " | Retrying on next cycle."
         );

         return false;
      }
   }
   else
   {
      // Subsequent uploads: request updates from the last
      // successfully stored candle onwards.
      copied = CopyRates(
         symbol,
         timeframe,
         lastTime,
         TimeCurrent(),
         rates
      );

      if(copied <= 0)
      {
         Print(
            "Incremental candle retrieval failed: ",
            symbol,
            " ",
            TimeframeName(timeframe),
            " | Error: ",
            GetLastError()
         );

         return false;
      }
   }

   if(copied <= 0)
   {
      Print(
         "No candle history available: ",
         symbol,
         " ",
         TimeframeName(timeframe)
      );

      return false;
   }

   string group =
      "{\"symbol\":\"" + symbol +
      "\",\"timeframe\":\"" +
      TimeframeName(timeframe) +
      "\",\"bars\":[";

   for(int i = 0; i < copied; i++)
   {
      if(i > 0)
         group += ",";

      datetime utcBarTime =
         ServerTimeToUTC(rates[i].time);

      group +=
         "{\"time\":" +
         IntegerToString((long)utcBarTime) +

         ",\"open\":" +
         DoubleToString(rates[i].open, 10) +

         ",\"high\":" +
         DoubleToString(rates[i].high, 10) +

         ",\"low\":" +
         DoubleToString(rates[i].low, 10) +

         ",\"close\":" +
         DoubleToString(rates[i].close, 10) +

         ",\"tick_volume\":" +
         IntegerToString((long)rates[i].tick_volume) +

         ",\"spread\":" +
         IntegerToString(rates[i].spread) +

         ",\"real_volume\":" +
         IntegerToString((long)rates[i].real_volume) +

         "}";
   }

   group += "]}";

   output = group;

   // Array indexing is oldest to newest.
   pendingTime = rates[copied - 1].time;

   Print(
      "Candle group prepared: ",
      symbol,
      " ",
      TimeframeName(timeframe),
      " | Bars: ",
      copied
   );

   return true;
}

//+------------------------------------------------------------------+
//| Timer: collect prices and incremental candle updates            |
//+------------------------------------------------------------------+
void OnTimer()
{
   string symbols[];

   int symbolCount =
      StringSplit(InpSymbols, ',', symbols);

   if(symbolCount != 1)
   {
      Print("TensoFx initial release supports EURUSD only.");
      return;
   }

   string configuredSymbol = symbols[0];

   StringTrimLeft(configuredSymbol);
   StringTrimRight(configuredSymbol);

   if(configuredSymbol != "EURUSD")
   {
      Print(
         "Unsupported symbol: ",
         configuredSymbol,
         ". Configure EURUSD only."
      );

      return;
   }

   symbols[0] = configuredSymbol;

   ServerUtcOffsetSeconds = GetServerUtcOffset();

   Print(
      "Broker UTC offset: ",
      ServerUtcOffsetSeconds / 3600.0,
      " hours"
   );

   string pricePayload = "";
   string candlePayload = "";

   int priceCount = 0;
   int candleCount = 0;

   bool pending[MAX_SYMBOLS][MAX_TIMEFRAMES];
   datetime pendingTimes[MAX_SYMBOLS][MAX_TIMEFRAMES];

   for(int i = 0; i < MAX_SYMBOLS; i++)
   {
      for(int j = 0; j < MAX_TIMEFRAMES; j++)
      {
         pending[i][j] = false;
         pendingTimes[i][j] = 0;
      }
   }

   // Collect current bid/ask prices.
   for(int i = 0; i < symbolCount; i++)
   {
      string symbol = symbols[i];

      StringTrimLeft(symbol);
      StringTrimRight(symbol);

      if(!SymbolSelect(symbol, true))
      {
         Print("Could not select symbol: ", symbol);
         continue;
      }

      MqlTick tick;

      if(SymbolInfoTick(symbol, tick))
      {
         int digits =
            (int)SymbolInfoInteger(
               symbol,
               SYMBOL_DIGITS
            );

         double point =
            SymbolInfoDouble(symbol, SYMBOL_POINT);

         if(point > 0 && tick.bid > 0 && tick.ask > tick.bid)
         {
            double spread =
               (tick.ask - tick.bid) / point;

            datetime utcTickTime =
               ServerTimeToUTC(tick.time);

            if(priceCount > 0)
               pricePayload += ",";

            pricePayload +=
               "{\"symbol\":\"" + symbol +
               "\",\"bid\":" +
               DoubleToString(tick.bid, digits) +
               ",\"ask\":" +
               DoubleToString(tick.ask, digits) +
               ",\"spread_points\":" +
               DoubleToString(spread, 1) +
               ",\"digits\":" +
               IntegerToString(digits) +
               ",\"tick_time\":" +
               IntegerToString((long)utcTickTime) +
               "}";

            priceCount++;
         }
      }

      // Collect historical or incremental OHLC candles.
      for(int j = 0; j < MAX_TIMEFRAMES; j++)
      {
         string group;
         datetime newLastTime = 0;

         if(!BuildCandleGroup(
            symbol,
            i,
            j,
            group,
            newLastTime
         ))
         {
            continue;
         }

         if(candleCount > 0)
            candlePayload += ",";

         candlePayload += group;
         candleCount++;

         pending[i][j] = true;
         pendingTimes[i][j] = newLastTime;
      }
   }

   if(priceCount == 0)
   {
      Print("No valid price records collected.");
      return;
   }

   string payload =
      "{\"source\":\"TensoFxBridge\",";

   payload +=
      "\"timestamp\":\"" +
      TimeToString(
         TimeGMT(),
         TIME_DATE | TIME_SECONDS
      ) +
      "\",";

   payload += "\"prices\":[" + pricePayload + "],";
   payload += "\"candles\":[" + candlePayload + "]}";

   // Convert JSON to UTF-8.
   char request[];
   char response[];

   string responseHeaders;

   StringToCharArray(
      payload,
      request,
      0,
      WHOLE_ARRAY,
      CP_UTF8
   );

   ArrayResize(request, ArraySize(request) - 1);

   string headers =
      "Content-Type: application/json\r\n" +
      "Authorization: Bearer " + InpApiKey + "\r\n";

   ResetLastError();

   int result = WebRequest(
      "POST",
      InpEndpoint,
      headers,
      InpTimeoutMs,
      request,
      response,
      responseHeaders
   );

   if(result == -1)
   {
      Print(
         "WebRequest failed. Error: ",
         GetLastError()
      );

      return;
   }

   string responseText =
      CharArrayToString(
         response,
         0,
         -1,
         CP_UTF8
      );

   Print(
      "TensoFxBridge HTTP ",
      result,
      " | ",
      responseText
   );

   // Advance timestamps only after confirmed successful storage.
   if(
      result == 200 &&
      StringFind(responseText, "\"status\":\"saved\"") >= 0
   )
   {
      for(int i = 0; i < symbolCount; i++)
      {
         for(int j = 0; j < MAX_TIMEFRAMES; j++)
         {
            if(pending[i][j])
            {
               LastSentTime[i][j] =
                  pendingTimes[i][j];
            }
         }
      }

      Print(
         "Upload successful. Prices: ",
         priceCount,
         " | Candle groups: ",
         candleCount
      );
   }
   else
   {
      Print(
         "Upload not confirmed. Candle timestamps retained for retry."
      );
   }
}

//+------------------------------------------------------------------+
