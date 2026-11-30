# Plate visibility report

Subject zone: PC right 40% × lower 60%; mobile lower 40%. RMS contrast is
measured on linear luminance. `visible` applies the subject-zone scrim for
the intended intensity. Ratios are `visible RMS / ungraded original RMS`.

Thresholds: hero ≥ 0.6, ambient ≥ 0.4, dense ≥ 0.25. Every plate must pass all three.

| Theme | Scene | Viewport | Original RMS | Graded RMS | Hero | Ambient | Dense |
|---|---|---|---:|---:|---:|---:|---:|
| light | 1-signin | pc | 0.194 | 0.202 | 0.875 | 0.729 | 0.573 |
| light | 1-signin | mobile | 0.104 | 0.11 | 0.867 | 0.74 | 0.582 |
| light | 2-dashboard | pc | 0.241 | 0.235 | 0.819 | 0.683 | 0.536 |
| light | 2-dashboard | mobile | 0.073 | 0.077 | 0.865 | 0.738 | 0.58 |
| light | 3-route | pc | 0.144 | 0.145 | 0.846 | 0.705 | 0.554 |
| light | 3-route | mobile | 0.095 | 0.1 | 0.863 | 0.737 | 0.579 |
| light | 4-documents | pc | 0.258 | 0.262 | 0.853 | 0.711 | 0.559 |
| light | 4-documents | mobile | 0.182 | 0.188 | 0.847 | 0.723 | 0.568 |
| light | 5-checkin | pc | 0.159 | 0.166 | 0.877 | 0.731 | 0.574 |
| light | 5-checkin | mobile | 0.086 | 0.091 | 0.868 | 0.741 | 0.582 |
| light | 6-empty | pc | 0.232 | 0.239 | 0.865 | 0.721 | 0.567 |
| light | 6-empty | mobile | 0.068 | 0.072 | 0.868 | 0.741 | 0.582 |
| light | 7-success | pc | 0.254 | 0.238 | 0.787 | 0.656 | 0.515 |
| light | 7-success | mobile | 0.073 | 0.078 | 0.876 | 0.748 | 0.588 |
| dark | 1-signin | pc | 0.194 | 0.156 | 0.675 | 0.563 | 0.442 |
| dark | 1-signin | mobile | 0.104 | 0.085 | 0.67 | 0.572 | 0.45 |
| dark | 2-dashboard | pc | 0.241 | 0.192 | 0.669 | 0.558 | 0.438 |
| dark | 2-dashboard | mobile | 0.073 | 0.06 | 0.674 | 0.575 | 0.452 |
| dark | 3-route | pc | 0.144 | 0.115 | 0.671 | 0.559 | 0.439 |
| dark | 3-route | mobile | 0.095 | 0.078 | 0.673 | 0.575 | 0.452 |
| dark | 4-documents | pc | 0.258 | 0.207 | 0.674 | 0.562 | 0.441 |
| dark | 4-documents | mobile | 0.182 | 0.147 | 0.662 | 0.565 | 0.444 |
| dark | 5-checkin | pc | 0.159 | 0.128 | 0.676 | 0.564 | 0.443 |
| dark | 5-checkin | mobile | 0.086 | 0.07 | 0.667 | 0.57 | 0.448 |
| dark | 6-empty | pc | 0.232 | 0.185 | 0.67 | 0.558 | 0.439 |
| dark | 6-empty | mobile | 0.068 | 0.055 | 0.663 | 0.566 | 0.445 |
| dark | 7-success | pc | 0.254 | 0.203 | 0.671 | 0.559 | 0.44 |
| dark | 7-success | mobile | 0.073 | 0.061 | 0.685 | 0.585 | 0.46 |
| cocoa | 1-signin | pc | 0.194 | 0.19 | 0.823 | 0.686 | 0.539 |
| cocoa | 1-signin | mobile | 0.104 | 0.106 | 0.836 | 0.713 | 0.561 |
| cocoa | 2-dashboard | pc | 0.241 | 0.234 | 0.816 | 0.68 | 0.534 |
| cocoa | 2-dashboard | mobile | 0.073 | 0.074 | 0.831 | 0.71 | 0.558 |
| cocoa | 3-route | pc | 0.144 | 0.141 | 0.823 | 0.685 | 0.539 |
| cocoa | 3-route | mobile | 0.095 | 0.097 | 0.837 | 0.715 | 0.562 |
| cocoa | 4-documents | pc | 0.258 | 0.252 | 0.82 | 0.684 | 0.537 |
| cocoa | 4-documents | mobile | 0.182 | 0.18 | 0.811 | 0.692 | 0.544 |
| cocoa | 5-checkin | pc | 0.159 | 0.159 | 0.84 | 0.7 | 0.55 |
| cocoa | 5-checkin | mobile | 0.086 | 0.087 | 0.83 | 0.708 | 0.556 |
| cocoa | 6-empty | pc | 0.232 | 0.226 | 0.818 | 0.682 | 0.536 |
| cocoa | 6-empty | mobile | 0.068 | 0.069 | 0.832 | 0.71 | 0.558 |
| cocoa | 7-success | pc | 0.254 | 0.247 | 0.817 | 0.681 | 0.535 |
| cocoa | 7-success | mobile | 0.073 | 0.076 | 0.854 | 0.729 | 0.573 |

## Worst case by intensity

- **hero**: 0.662 of original (dark/4-documents/mobile), threshold 0.6.
- **ambient**: 0.558 of original (dark/2-dashboard/pc), threshold 0.4.
- **dense**: 0.438 of original (dark/2-dashboard/pc), threshold 0.25.

