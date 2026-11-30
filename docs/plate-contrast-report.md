# Plate contrast report

Worst-case contrast for every declared text region over every generated plate.
Backgrounds are composited from the plate zone p05/p95 luminance, the strong
end of the directional text-zone scrim, and the panel opacity. Body, small
text, links and chips require 4.5:1;
icons and UI glyphs require 3:1; the single sign-in display headline requires 7:1.

Checked **213 rows** across 42 plates. **0 failures.**

| Theme | Rows | Worst ratio | Failures |
|---|---:|---:|---:|
| light | 71 | 4.84:1 | 0 |
| dark | 71 | 5.29:1 | 0 |
| cocoa | 71 | 6.19:1 | 0 |

## Detail

| Plate | Zone | Region | Surface | Worst ratio | Required | Result |
|---|---|---|---|---:|---:|---|
| light_1-signin_pc | left-60 | sidebar | glass-strong | 5.02:1 | 4.5:1 | PASS |
| light_1-signin_pc | top-12 | top-bar | glass-strong | 5.06:1 | 4.5:1 | PASS |
| light_1-signin_pc | left-60 | content-column | glass | 4.89:1 | 4.5:1 | PASS |
| light_1-signin_pc | left-60 | dense-table | solid | 5.19:1 | 4.5:1 | PASS |
| light_1-signin_pc | left-60 | overlay-panel | solid | 5.19:1 | 4.5:1 | PASS |
| light_1-signin_mobile | upper-55 | header | glass-strong | 5.1:1 | 4.5:1 | PASS |
| light_1-signin_mobile | upper-55 | hero-cards | glass | 5.02:1 | 4.5:1 | PASS |
| light_1-signin_mobile | bottom-15 | bottom-nav | glass-strong | 4.97:1 | 4.5:1 | PASS |
| light_1-signin_mobile | lower-40 | dense-content | solid | 5.19:1 | 4.5:1 | PASS |
| light_1-signin_mobile | lower-40 | sheet | solid | 5.19:1 | 4.5:1 | PASS |
| light_1-signin_mobile | upper-55 | display-headline | headline | 11.29:1 | 7:1 | PASS |
| light_2-dashboard_pc | left-60 | sidebar | glass-strong | 5.01:1 | 4.5:1 | PASS |
| light_2-dashboard_pc | top-12 | top-bar | glass-strong | 5.1:1 | 4.5:1 | PASS |
| light_2-dashboard_pc | left-60 | content-column | glass | 4.88:1 | 4.5:1 | PASS |
| light_2-dashboard_pc | left-60 | dense-table | solid | 5.19:1 | 4.5:1 | PASS |
| light_2-dashboard_pc | left-60 | overlay-panel | solid | 5.19:1 | 4.5:1 | PASS |
| light_2-dashboard_mobile | upper-55 | header | glass-strong | 5.1:1 | 4.5:1 | PASS |
| light_2-dashboard_mobile | upper-55 | hero-cards | glass | 5.06:1 | 4.5:1 | PASS |
| light_2-dashboard_mobile | bottom-15 | bottom-nav | glass-strong | 4.97:1 | 4.5:1 | PASS |
| light_2-dashboard_mobile | lower-40 | dense-content | solid | 5.19:1 | 4.5:1 | PASS |
| light_2-dashboard_mobile | lower-40 | sheet | solid | 5.19:1 | 4.5:1 | PASS |
| light_3-route_pc | left-60 | sidebar | glass-strong | 4.98:1 | 4.5:1 | PASS |
| light_3-route_pc | top-12 | top-bar | glass-strong | 5.1:1 | 4.5:1 | PASS |
| light_3-route_pc | left-60 | content-column | glass | 4.85:1 | 4.5:1 | PASS |
| light_3-route_pc | left-60 | dense-table | solid | 5.19:1 | 4.5:1 | PASS |
| light_3-route_pc | left-60 | overlay-panel | solid | 5.19:1 | 4.5:1 | PASS |
| light_3-route_mobile | upper-55 | header | glass-strong | 5.1:1 | 4.5:1 | PASS |
| light_3-route_mobile | upper-55 | hero-cards | glass | 5.02:1 | 4.5:1 | PASS |
| light_3-route_mobile | bottom-15 | bottom-nav | glass-strong | 4.97:1 | 4.5:1 | PASS |
| light_3-route_mobile | lower-40 | dense-content | solid | 5.19:1 | 4.5:1 | PASS |
| light_3-route_mobile | lower-40 | sheet | solid | 5.19:1 | 4.5:1 | PASS |
| light_4-documents_pc | left-60 | sidebar | glass-strong | 4.97:1 | 4.5:1 | PASS |
| light_4-documents_pc | top-12 | top-bar | glass-strong | 5.02:1 | 4.5:1 | PASS |
| light_4-documents_pc | left-60 | content-column | glass | 4.84:1 | 4.5:1 | PASS |
| light_4-documents_pc | left-60 | dense-table | solid | 5.19:1 | 4.5:1 | PASS |
| light_4-documents_pc | left-60 | overlay-panel | solid | 5.19:1 | 4.5:1 | PASS |
| light_4-documents_mobile | upper-55 | header | glass-strong | 5.06:1 | 4.5:1 | PASS |
| light_4-documents_mobile | upper-55 | hero-cards | glass | 4.97:1 | 4.5:1 | PASS |
| light_4-documents_mobile | bottom-15 | bottom-nav | glass-strong | 4.97:1 | 4.5:1 | PASS |
| light_4-documents_mobile | lower-40 | dense-content | solid | 5.19:1 | 4.5:1 | PASS |
| light_4-documents_mobile | lower-40 | sheet | solid | 5.19:1 | 4.5:1 | PASS |
| light_5-checkin_pc | left-60 | sidebar | glass-strong | 4.97:1 | 4.5:1 | PASS |
| light_5-checkin_pc | top-12 | top-bar | glass-strong | 5.02:1 | 4.5:1 | PASS |
| light_5-checkin_pc | left-60 | content-column | glass | 4.85:1 | 4.5:1 | PASS |
| light_5-checkin_pc | left-60 | dense-table | solid | 5.19:1 | 4.5:1 | PASS |
| light_5-checkin_pc | left-60 | overlay-panel | solid | 5.19:1 | 4.5:1 | PASS |
| light_5-checkin_mobile | upper-55 | header | glass-strong | 5.1:1 | 4.5:1 | PASS |
| light_5-checkin_mobile | upper-55 | hero-cards | glass | 5.06:1 | 4.5:1 | PASS |
| light_5-checkin_mobile | bottom-15 | bottom-nav | glass-strong | 4.97:1 | 4.5:1 | PASS |
| light_5-checkin_mobile | lower-40 | dense-content | solid | 5.19:1 | 4.5:1 | PASS |
| light_5-checkin_mobile | lower-40 | sheet | solid | 5.19:1 | 4.5:1 | PASS |
| light_6-empty_pc | left-60 | sidebar | glass-strong | 5.02:1 | 4.5:1 | PASS |
| light_6-empty_pc | top-12 | top-bar | glass-strong | 5.1:1 | 4.5:1 | PASS |
| light_6-empty_pc | left-60 | content-column | glass | 4.89:1 | 4.5:1 | PASS |
| light_6-empty_pc | left-60 | dense-table | solid | 5.19:1 | 4.5:1 | PASS |
| light_6-empty_pc | left-60 | overlay-panel | solid | 5.19:1 | 4.5:1 | PASS |
| light_6-empty_mobile | upper-55 | header | glass-strong | 5.1:1 | 4.5:1 | PASS |
| light_6-empty_mobile | upper-55 | hero-cards | glass | 5.06:1 | 4.5:1 | PASS |
| light_6-empty_mobile | bottom-15 | bottom-nav | glass-strong | 4.97:1 | 4.5:1 | PASS |
| light_6-empty_mobile | lower-40 | dense-content | solid | 5.19:1 | 4.5:1 | PASS |
| light_6-empty_mobile | lower-40 | sheet | solid | 5.19:1 | 4.5:1 | PASS |
| light_7-success_pc | left-60 | sidebar | glass-strong | 4.97:1 | 4.5:1 | PASS |
| light_7-success_pc | top-12 | top-bar | glass-strong | 5.06:1 | 4.5:1 | PASS |
| light_7-success_pc | left-60 | content-column | glass | 4.85:1 | 4.5:1 | PASS |
| light_7-success_pc | left-60 | dense-table | solid | 5.19:1 | 4.5:1 | PASS |
| light_7-success_pc | left-60 | overlay-panel | solid | 5.19:1 | 4.5:1 | PASS |
| light_7-success_mobile | upper-55 | header | glass-strong | 5.11:1 | 4.5:1 | PASS |
| light_7-success_mobile | upper-55 | hero-cards | glass | 5.06:1 | 4.5:1 | PASS |
| light_7-success_mobile | bottom-15 | bottom-nav | glass-strong | 4.97:1 | 4.5:1 | PASS |
| light_7-success_mobile | lower-40 | dense-content | solid | 5.19:1 | 4.5:1 | PASS |
| light_7-success_mobile | lower-40 | sheet | solid | 5.19:1 | 4.5:1 | PASS |
| dark_1-signin_pc | left-60 | sidebar | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_1-signin_pc | top-12 | top-bar | glass-strong | 5.52:1 | 4.5:1 | PASS |
| dark_1-signin_pc | left-60 | content-column | glass | 5.35:1 | 4.5:1 | PASS |
| dark_1-signin_pc | left-60 | dense-table | solid | 5.58:1 | 4.5:1 | PASS |
| dark_1-signin_pc | left-60 | overlay-panel | solid | 5.58:1 | 4.5:1 | PASS |
| dark_1-signin_mobile | upper-55 | header | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_1-signin_mobile | upper-55 | hero-cards | glass | 5.33:1 | 4.5:1 | PASS |
| dark_1-signin_mobile | bottom-15 | bottom-nav | glass-strong | 5.58:1 | 4.5:1 | PASS |
| dark_1-signin_mobile | lower-40 | dense-content | solid | 5.58:1 | 4.5:1 | PASS |
| dark_1-signin_mobile | lower-40 | sheet | solid | 5.58:1 | 4.5:1 | PASS |
| dark_1-signin_mobile | upper-55 | display-headline | headline | 7.1:1 | 7:1 | PASS |
| dark_2-dashboard_pc | left-60 | sidebar | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_2-dashboard_pc | top-12 | top-bar | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_2-dashboard_pc | left-60 | content-column | glass | 5.34:1 | 4.5:1 | PASS |
| dark_2-dashboard_pc | left-60 | dense-table | solid | 5.58:1 | 4.5:1 | PASS |
| dark_2-dashboard_pc | left-60 | overlay-panel | solid | 5.58:1 | 4.5:1 | PASS |
| dark_2-dashboard_mobile | upper-55 | header | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_2-dashboard_mobile | upper-55 | hero-cards | glass | 5.33:1 | 4.5:1 | PASS |
| dark_2-dashboard_mobile | bottom-15 | bottom-nav | glass-strong | 5.58:1 | 4.5:1 | PASS |
| dark_2-dashboard_mobile | lower-40 | dense-content | solid | 5.58:1 | 4.5:1 | PASS |
| dark_2-dashboard_mobile | lower-40 | sheet | solid | 5.58:1 | 4.5:1 | PASS |
| dark_3-route_pc | left-60 | sidebar | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_3-route_pc | top-12 | top-bar | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_3-route_pc | left-60 | content-column | glass | 5.4:1 | 4.5:1 | PASS |
| dark_3-route_pc | left-60 | dense-table | solid | 5.58:1 | 4.5:1 | PASS |
| dark_3-route_pc | left-60 | overlay-panel | solid | 5.58:1 | 4.5:1 | PASS |
| dark_3-route_mobile | upper-55 | header | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_3-route_mobile | upper-55 | hero-cards | glass | 5.34:1 | 4.5:1 | PASS |
| dark_3-route_mobile | bottom-15 | bottom-nav | glass-strong | 5.58:1 | 4.5:1 | PASS |
| dark_3-route_mobile | lower-40 | dense-content | solid | 5.58:1 | 4.5:1 | PASS |
| dark_3-route_mobile | lower-40 | sheet | solid | 5.58:1 | 4.5:1 | PASS |
| dark_4-documents_pc | left-60 | sidebar | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_4-documents_pc | top-12 | top-bar | glass-strong | 5.47:1 | 4.5:1 | PASS |
| dark_4-documents_pc | left-60 | content-column | glass | 5.35:1 | 4.5:1 | PASS |
| dark_4-documents_pc | left-60 | dense-table | solid | 5.58:1 | 4.5:1 | PASS |
| dark_4-documents_pc | left-60 | overlay-panel | solid | 5.58:1 | 4.5:1 | PASS |
| dark_4-documents_mobile | upper-55 | header | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_4-documents_mobile | upper-55 | hero-cards | glass | 5.33:1 | 4.5:1 | PASS |
| dark_4-documents_mobile | bottom-15 | bottom-nav | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_4-documents_mobile | lower-40 | dense-content | solid | 5.58:1 | 4.5:1 | PASS |
| dark_4-documents_mobile | lower-40 | sheet | solid | 5.58:1 | 4.5:1 | PASS |
| dark_5-checkin_pc | left-60 | sidebar | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_5-checkin_pc | top-12 | top-bar | glass-strong | 5.52:1 | 4.5:1 | PASS |
| dark_5-checkin_pc | left-60 | content-column | glass | 5.35:1 | 4.5:1 | PASS |
| dark_5-checkin_pc | left-60 | dense-table | solid | 5.58:1 | 4.5:1 | PASS |
| dark_5-checkin_pc | left-60 | overlay-panel | solid | 5.58:1 | 4.5:1 | PASS |
| dark_5-checkin_mobile | upper-55 | header | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_5-checkin_mobile | upper-55 | hero-cards | glass | 5.34:1 | 4.5:1 | PASS |
| dark_5-checkin_mobile | bottom-15 | bottom-nav | glass-strong | 5.58:1 | 4.5:1 | PASS |
| dark_5-checkin_mobile | lower-40 | dense-content | solid | 5.58:1 | 4.5:1 | PASS |
| dark_5-checkin_mobile | lower-40 | sheet | solid | 5.58:1 | 4.5:1 | PASS |
| dark_6-empty_pc | left-60 | sidebar | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_6-empty_pc | top-12 | top-bar | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_6-empty_pc | left-60 | content-column | glass | 5.33:1 | 4.5:1 | PASS |
| dark_6-empty_pc | left-60 | dense-table | solid | 5.58:1 | 4.5:1 | PASS |
| dark_6-empty_pc | left-60 | overlay-panel | solid | 5.58:1 | 4.5:1 | PASS |
| dark_6-empty_mobile | upper-55 | header | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_6-empty_mobile | upper-55 | hero-cards | glass | 5.34:1 | 4.5:1 | PASS |
| dark_6-empty_mobile | bottom-15 | bottom-nav | glass-strong | 5.58:1 | 4.5:1 | PASS |
| dark_6-empty_mobile | lower-40 | dense-content | solid | 5.58:1 | 4.5:1 | PASS |
| dark_6-empty_mobile | lower-40 | sheet | solid | 5.58:1 | 4.5:1 | PASS |
| dark_7-success_pc | left-60 | sidebar | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_7-success_pc | top-12 | top-bar | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_7-success_pc | left-60 | content-column | glass | 5.34:1 | 4.5:1 | PASS |
| dark_7-success_pc | left-60 | dense-table | solid | 5.58:1 | 4.5:1 | PASS |
| dark_7-success_pc | left-60 | overlay-panel | solid | 5.58:1 | 4.5:1 | PASS |
| dark_7-success_mobile | upper-55 | header | glass-strong | 5.46:1 | 4.5:1 | PASS |
| dark_7-success_mobile | upper-55 | hero-cards | glass | 5.29:1 | 4.5:1 | PASS |
| dark_7-success_mobile | bottom-15 | bottom-nav | glass-strong | 5.58:1 | 4.5:1 | PASS |
| dark_7-success_mobile | lower-40 | dense-content | solid | 5.58:1 | 4.5:1 | PASS |
| dark_7-success_mobile | lower-40 | sheet | solid | 5.58:1 | 4.5:1 | PASS |
| cocoa_1-signin_pc | left-60 | sidebar | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_1-signin_pc | top-12 | top-bar | glass-strong | 6.47:1 | 4.5:1 | PASS |
| cocoa_1-signin_pc | left-60 | content-column | glass | 6.3:1 | 4.5:1 | PASS |
| cocoa_1-signin_pc | left-60 | dense-table | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_1-signin_pc | left-60 | overlay-panel | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_1-signin_mobile | upper-55 | header | glass-strong | 6.47:1 | 4.5:1 | PASS |
| cocoa_1-signin_mobile | upper-55 | hero-cards | glass | 6.41:1 | 4.5:1 | PASS |
| cocoa_1-signin_mobile | bottom-15 | bottom-nav | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_1-signin_mobile | lower-40 | dense-content | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_1-signin_mobile | lower-40 | sheet | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_1-signin_mobile | upper-55 | display-headline | headline | 11.93:1 | 7:1 | PASS |
| cocoa_2-dashboard_pc | left-60 | sidebar | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_2-dashboard_pc | top-12 | top-bar | glass-strong | 6.47:1 | 4.5:1 | PASS |
| cocoa_2-dashboard_pc | left-60 | content-column | glass | 6.24:1 | 4.5:1 | PASS |
| cocoa_2-dashboard_pc | left-60 | dense-table | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_2-dashboard_pc | left-60 | overlay-panel | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_2-dashboard_mobile | upper-55 | header | glass-strong | 6.52:1 | 4.5:1 | PASS |
| cocoa_2-dashboard_mobile | upper-55 | hero-cards | glass | 6.47:1 | 4.5:1 | PASS |
| cocoa_2-dashboard_mobile | bottom-15 | bottom-nav | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_2-dashboard_mobile | lower-40 | dense-content | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_2-dashboard_mobile | lower-40 | sheet | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_3-route_pc | left-60 | sidebar | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_3-route_pc | top-12 | top-bar | glass-strong | 6.52:1 | 4.5:1 | PASS |
| cocoa_3-route_pc | left-60 | content-column | glass | 6.24:1 | 4.5:1 | PASS |
| cocoa_3-route_pc | left-60 | dense-table | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_3-route_pc | left-60 | overlay-panel | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_3-route_mobile | upper-55 | header | glass-strong | 6.47:1 | 4.5:1 | PASS |
| cocoa_3-route_mobile | upper-55 | hero-cards | glass | 6.41:1 | 4.5:1 | PASS |
| cocoa_3-route_mobile | bottom-15 | bottom-nav | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_3-route_mobile | lower-40 | dense-content | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_3-route_mobile | lower-40 | sheet | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_4-documents_pc | left-60 | sidebar | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_4-documents_pc | top-12 | top-bar | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_4-documents_pc | left-60 | content-column | glass | 6.19:1 | 4.5:1 | PASS |
| cocoa_4-documents_pc | left-60 | dense-table | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_4-documents_pc | left-60 | overlay-panel | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_4-documents_mobile | upper-55 | header | glass-strong | 6.47:1 | 4.5:1 | PASS |
| cocoa_4-documents_mobile | upper-55 | hero-cards | glass | 6.36:1 | 4.5:1 | PASS |
| cocoa_4-documents_mobile | bottom-15 | bottom-nav | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_4-documents_mobile | lower-40 | dense-content | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_4-documents_mobile | lower-40 | sheet | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_5-checkin_pc | left-60 | sidebar | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_5-checkin_pc | top-12 | top-bar | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_5-checkin_pc | left-60 | content-column | glass | 6.24:1 | 4.5:1 | PASS |
| cocoa_5-checkin_pc | left-60 | dense-table | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_5-checkin_pc | left-60 | overlay-panel | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_5-checkin_mobile | upper-55 | header | glass-strong | 6.52:1 | 4.5:1 | PASS |
| cocoa_5-checkin_mobile | upper-55 | hero-cards | glass | 6.42:1 | 4.5:1 | PASS |
| cocoa_5-checkin_mobile | bottom-15 | bottom-nav | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_5-checkin_mobile | lower-40 | dense-content | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_5-checkin_mobile | lower-40 | sheet | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_6-empty_pc | left-60 | sidebar | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_6-empty_pc | top-12 | top-bar | glass-strong | 6.52:1 | 4.5:1 | PASS |
| cocoa_6-empty_pc | left-60 | content-column | glass | 6.25:1 | 4.5:1 | PASS |
| cocoa_6-empty_pc | left-60 | dense-table | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_6-empty_pc | left-60 | overlay-panel | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_6-empty_mobile | upper-55 | header | glass-strong | 6.52:1 | 4.5:1 | PASS |
| cocoa_6-empty_mobile | upper-55 | hero-cards | glass | 6.41:1 | 4.5:1 | PASS |
| cocoa_6-empty_mobile | bottom-15 | bottom-nav | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_6-empty_mobile | lower-40 | dense-content | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_6-empty_mobile | lower-40 | sheet | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_7-success_pc | left-60 | sidebar | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_7-success_pc | top-12 | top-bar | glass-strong | 6.47:1 | 4.5:1 | PASS |
| cocoa_7-success_pc | left-60 | content-column | glass | 6.24:1 | 4.5:1 | PASS |
| cocoa_7-success_pc | left-60 | dense-table | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_7-success_pc | left-60 | overlay-panel | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_7-success_mobile | upper-55 | header | glass-strong | 6.52:1 | 4.5:1 | PASS |
| cocoa_7-success_mobile | upper-55 | hero-cards | glass | 6.47:1 | 4.5:1 | PASS |
| cocoa_7-success_mobile | bottom-15 | bottom-nav | glass-strong | 6.41:1 | 4.5:1 | PASS |
| cocoa_7-success_mobile | lower-40 | dense-content | solid | 6.58:1 | 4.5:1 | PASS |
| cocoa_7-success_mobile | lower-40 | sheet | solid | 6.58:1 | 4.5:1 | PASS |

## Suggested minimums

No failures. `contrastSuggestions` in the manifest is empty.

Generated by `pnpm plates:contrast`. Re-run after any plate, token or zone change.
