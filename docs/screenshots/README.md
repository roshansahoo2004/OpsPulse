# Screenshot inventory

All nine user-supplied PNGs decoded successfully and were reviewed visually.
The [gallery](../../README.md#screenshots) uses the original capture dimensions.

The genuine screenshots were edited only for privacy. Eight account email
regions were permanently replaced with opaque, matching background pixels.
The mobile drawer was unchanged. All filenames, dimensions and other pixels
were preserved. Visual review found no visible personal email, plaintext
password, API key or token.

| Desktop file | Pixels | Visible content |
| --- | ---: | --- |
| `dashboard.png` | 1071 × 600 | Four services and one resolved incident |
| `login.png` | 1890 × 897 | Sign-in form with masked password |
| `services.png` | 1880 × 906 | Online and offline checks, timings and filters |
| `service-details.png` | 1900 × 887 | Online service and last observation |
| `incidents.png` | 1905 × 902 | Critical incident marked resolved |
| `report-incident.png` | 1891 × 907 | Service selection and incident fields |
| `resolved-incident.png` | 1903 × 855 | Resolution time and notes |

| Mobile file | Pixels | Visible content |
| --- | ---: | --- |
| `mobile-dashboard.png` | 393 × 795 | Summary cards with navigation closed |
| `mobile-drawer.png` | 392 × 790 | Navigation with Incidents selected |

## Recapture guide

From D:\OpsPulse with local MongoDB running, start `npm.cmd run dev`.
Open http://127.0.0.1:5173 in a clean Chrome window. Use a dedicated demo
account with a nonpersonal email. Leave both fields blank for login.png.
Add a public service you control or have permission to check. Choose Check now
and wait for a real result. Report a demo incident, resolve it with nonsensitive
notes and refresh Dashboard. Do not simulate health results.

In Chrome DevTools use Ctrl+Shift+M, Responsive, 1440 × 900 at 100% zoom
for desktop. Switch to 360 × 800 for the last two. Use Ctrl+Shift+P and
Capture screenshot. Save PNGs in this directory with the exact names below.

Check for clipping and legibility. Exclude passwords, private endpoints,
tokens, personal data, browser chrome, autofill prompts and notifications.
Recapture unsafe images. Add relative image links to the root README only
after inspecting the files. Stop the servers with q.
