TensoFx V3 — Theme Customisation Specification

Feature: Personalised App Themes
Status: Proposed — Approved for Roadmap
Default appearance: Dark Navy / Gold

1. Purpose

Allow every TensoFx user to personalise the application's accent colours without compromising readability, consistency or the meaning of trading information.

Theme selection is a user-interface preference. It must not affect market analysis, strategy calculations, chart data or trading decisions.

2. Default Theme

The default appearance remains the existing TensoFx dark navy and gold design.

Existing users must retain a familiar interface unless they deliberately select another theme.

3. Planned Colour Themes

The initial theme collection should include:

- Gold — default TensoFx identity.
- Blue — professional blue accent.
- Emerald — green accent.
- Violet — purple accent.
- Rose — rose accent.
- Cyan — cyan accent.

The final palettes must use coordinated shades rather than changing only one colour value.

Additional themes may be introduced later.

4. User Controls

Theme selection should be available under:

Profile → Preferences → Appearance

Users should be able to:

- Preview available themes.
- Select their preferred accent colour.
- Apply the selection immediately.
- Save their preference.
- Restore the default theme.

Theme controls must be usable on mobile devices.

5. Application-Wide Consistency

The selected theme should consistently affect:

- Navigation highlights.
- Buttons and interactive controls.
- Active tabs.
- Selected menu items.
- Cards and interface accents.
- Notifications and highlights.
- Relevant chart interface elements.

The selected theme must not change the meaning of trading information.

Bullish and bearish candle colours, BUY and SELL classifications, warnings and risk indicators must retain clear and consistent meanings regardless of the selected app theme.

6. Separate Theme and Display Mode

Accent-colour selection and display mode are separate preferences.

The architecture should allow future support for:

- Dark mode.
- Light mode.
- Independent accent-colour selection.

The initial implementation should preserve the existing dark appearance. Light mode can be introduced as a separate development task after the accent-colour system is stable.

7. Persistence

A user's selected theme should remain active after:

- Refreshing the application.
- Closing and reopening the application.
- Signing out and signing back in.

For the initial implementation, local device storage may be used.

The architecture should allow future synchronisation with the authenticated user's account preferences in Cloudflare D1, so the selection can follow the user across devices.

Do not overwrite existing authentication or user records when introducing theme preferences.

8. Technical Requirements

- Use centralised CSS custom properties or design tokens.
- Avoid hardcoding theme colours throughout individual components.
- Validate theme identifiers against an approved list.
- Apply a safe default if a saved theme is missing or invalid.
- Avoid a flash of the wrong theme during application startup.
- Keep theme handling independent from the analysis and strategy engines.
- Do not introduce paid services or unnecessary dependencies.

9. Accessibility and Readability

Every theme must maintain:

- Sufficient text/background contrast.
- Readable labels and controls.
- Visible keyboard focus indicators where applicable.
- Clear distinction between selected and unselected controls.
- Consistent warning and status indicators.

A visually attractive theme must never make trading information difficult to interpret.

10. Testing Requirements

Before declaring the feature complete, verify:

1. Every available theme can be selected.
2. The selection updates the interface consistently.
3. The selected theme survives a page refresh.
4. The default theme is restored correctly.
5. Invalid saved preferences fall back safely.
6. Theme selection does not affect market data or analytical results.
7. Trading chart information remains understandable.
8. The controls work on mobile screens.

11. Implementation Roadmap

The planned implementation sequence is:

1. Define central theme tokens.
2. Implement the theme-selection interface in Profile Preferences.
3. Implement theme application and validation.
4. Implement local persistence.
5. Test the complete interface across all themes.
6. Consider account-level preference synchronisation.
7. Consider light mode as a separate enhancement.

12. Safety and Scope

Theme customisation is strictly a presentation feature.

It must never:

- Change trading strategy rules.
- Change risk settings.
- Change market-data values.
- Modify BUY, SELL or WAIT decisions.
- Alter bullish or bearish candle interpretation.
- Hide critical warnings or risk restrictions.

Final principle: Every TensoFx user should be able to make the application feel personal while retaining the same analytical integrity and trading-information clarity.
