# RTC BUS — College Bus Tracker

AI Around Campus project: live college bus tracking from student
boarding stops to campus, with AI prediction of arrival time (ETA),
delay and seat availability.

## Run it in VS Code

1. Unzip the project folder.
2. VS Code → **File → Open Folder** → select `rtc-bus`.
3. Open `index.html` → **Go Live** (Live Server extension),
   or double-click `index.html` to open it in the browser.

No npm, no build step, no server needed.

## College photo background

Put your college photo in the `images` folder and rename it to
`college.jpg`. It becomes the hero background automatically.

## How to alter it

- **Routes and stops:** edit `ROUTES` at the top of `script.js`.
  Put your real college bus route names and boarding stop names there.
- **Buses:** edit the `buses` list in `script.js` (bus number, route,
  progress, crowd, driver).
- **Colours:** edit the variables at the top of `style.css`.
- **App name / text:** search `RTC BUS` in `index.html`.

## How the AI works (for viva)

Predicted time = Base travel time × Peak-hour factor × Traffic factor
× Weather factor × Day factor.

- Peak hours (7–9 AM, 4–6 PM) multiply time by 1.35.
- Rain multiplies by 1.25, heavy rain by 1.45.
- Traffic slider adds up to 80% extra time.
- Crowd is predicted from college timings (morning/evening rush)
  plus the bus's current occupancy.
- The app recommends the best bus on the route (fastest + least crowded).

Live movement is simulated for the demo. A real version would use
GPS from each bus, learn from past trip data (regression model), and
send delay alerts to students.

## Presentation plan (8 slides)

1. Title — RTC BUS: Smart College Bus Tracker
2. Field observation — bus bay photos, student quotes, survey numbers
3. Problem — students don't know when the college bus will reach their stop; long waits, missed buses, late to class
4. Objectives — live tracking, ETA prediction, crowd prediction, alerts
5. Analysis — survey results, peak-hour crowd chart
6. AI solution — live demo of this website
7. Outcomes — less waiting, better planning, fewer missed buses
8. AI declaration + learning outcomes

## AI declaration (sample)

"We used AI tools ethically for idea generation, research and code
assistance. The campus observation, problem selection, testing and
presentation were done by our team."

## RTC BUS unique features

- **Live Arrival Board** — every college bus with a live seconds
  countdown (MM:SS) to its next stop, expected clock time and status.
- **Arrival Entry register** — staff/route incharge can record bus
  arrivals (bus, stop, time with seconds, status, entered by, remarks).
  Entries save in the browser and can be downloaded as CSV.
- **College photo background** — put the college photo at
  `images/college.jpg`. It appears behind the whole page and in the
  hero section automatically. (Photo can be added later; the design
  works without it too.)

## Images

- `images/college.jpg` — Rathinam College campus aerial photo (provided by student), used as hero and opening background,
  used as page + hero background and in the gallery.
- `images/campus.jpg` — Rathinam College campus photo.
  Source: https://www.tamilnaducolleges.org/arts-and-science-colleges-in-coimbatore-district/rathinam-college-of-arts-&-science/2205
- `images/bus.jpg` — Rathinam College buses photo.
  Source: https://www.shiksha.com/college/rathinam-college-of-arts-and-science-coimbatore-25364/gallery
- `images/logo.png` — Rathinam College of Arts & Science logo.
  Source: https://csat.sunstone.in/

## Extra unique features

- Opening splash animation with college logo and a bus driving across.
- Scroll reveal animations for every section and card.
- Campus & Buses photo gallery.
- Notify Me button (browser notification + favourite bus saved).
- Voice Alert button (speaks the bus ETA and crowd level).

## Real route added: Cab 28

- Morning: Kanakkampalayam 6:50 AM → Tirupur (approx. 7:20 AM) →
  Mangalam (approx. 7:50 AM) → Sulur (approx. 8:10 AM) →
  Rathinam College 8:40 AM.
- Evening: Rathinam College 5:30 PM → Sulur (approx. 6:00 PM) →
  Mangalam (approx. 6:35 PM) → Tirupur (approx. 7:20 PM) →
  Kanakkampalayam 8:20 PM (last stop).
- Start/end times are real; intermediate times are approximate.
- Next route to add: Bus No. 3 (details awaited from student).

## Real route added: Bus 34

- Morning: Tirupur Old Bus Stand 6:15 AM → Palladam (approx. 7:00 AM) →
  Sulur (approx. 7:45 AM) → L&T Bypass (approx. 8:10 AM) →
  Rathinam College 8:30 AM.
- Evening: Rathinam College 5:25 PM → L&T Bypass (approx. 5:45 PM) →
  Sulur (approx. 6:10 PM) → Palladam (approx. 7:00 PM) →
  Tirupur Old Bus Stand 8:00 PM (last stop).
- Start/end times are real; intermediate times are approximate.

## Royal Smart Features added

- Leave Home Alarm: calculates exact leave time from AI ETA and walking
  minutes, then alerts with toast, notification and voice.
- Live Seat Map: 40-seat visual map showing free and taken seats for the
  selected bus, updated from the AI crowd prediction.
- Digital Student Bus Pass: MANO G, Batch 2026-2030, ID RTC2026BAM047,
  route selector, pass code and downloadable PNG pass.
- Tamil Voice announcement for the selected bus.
- Delay Reason explanation in the AI prediction result.
- Guided Demo Tour button for presentation day, stepping through every
  section with explanation text.
- Royal black/maroon/navy/gold design with Rathinam Technical Campus logo.

## College bus photo and video

- Bus photo updated from the student-shared Rathinam college bus video
  thumbnail (two yellow Rathinam college buses, front view).
- Video embedded in the project: https://youtu.be/ye8H-yQ3YBM
  (YouTube embed, internet required to play).
