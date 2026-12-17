# RTC BUS — College Bus Tracker
## Presentation, Demo & Viva Cheat Sheet

## 30-second intro (appadiye sollalam)

> "My project is RTC BUS, a Smart College Bus Tracker. Students
> wait at their boarding stop without knowing when the college bus will
> arrive, so they either wait for a long time or miss the bus and come
> late to class. RTC BUS shows live college buses on a route map
> and uses AI to predict arrival time, delay and seat availability
> based on time, traffic and weather. It also tells students when to
> leave home. It is built with HTML, CSS and JavaScript."

## Demo flow — indha order-laye kaatunga

1. **Home:** "Idhu dhaan main page. College buses live-a theriyum, mela stats irukku."
2. **Boarding stop select:** Unga stop select panni "Find My College Bus" click pannunga.
3. **Live map:** Route select panni, bus map-la move aaguradha kaatunga. Next stop enna nu sollunga.
4. **Bus card:** Oru bus click pannunga — ETA to college, delay, crowd/seat level theriyum.
5. **AI Prediction:** Time-a 8 AM, traffic-a adhigam, weather-a Rain nu maathi "Predict with AI" click pannunga. ETA eppadi increase aagudhu nu kaatunga.
6. **Crowd chart:** "Morning 8 AM and evening 5 PM dhaan romba crowd" nu graph vechu explain pannunga.

## 8-slide presentation outline

1. **Title** — RTC BUS: Smart College Bus Tracker, your name, class
2. **Field Observation** — bus bay / boarding stop photos, student quotes, survey numbers
3. **Problem** — unknown arrival time, long waits, missed buses, late to class
4. **Objectives** — live tracking, ETA prediction, seat prediction, leave-home alert
5. **Analysis** — survey results, peak-hour crowd chart, delay reasons
6. **AI Solution** — live demo screenshots: map, prediction, recommendation
7. **Outcomes** — less waiting, fewer missed buses, better morning planning
8. **AI Declaration + Learning** — tools used ethically, what you learned

## Viva questions & easy answers

**Q: Enna technologies use pannineenga?**
HTML for structure, CSS for design and responsive layout, JavaScript
for live simulation, search and the AI prediction model. No framework,
so it runs anywhere, even by opening index.html.

**Q: AI enga use aagudhu?**
ETA prediction-la. Predicted time = Base travel time × Peak-hour
factor × Traffic factor × Weather factor × Day factor. Crowd-um
college timings vechu predict aagudhu, apram AI best bus-a recommend
pannudhu.

**Q: Live location eppadi varudhu?**
Demo-la simulated. Real version-la ovvoru college bus-layum GPS
device vechu, location-a server-ku anuppi, app-la live-a kaatuvom.

**Q: Data enga save aagudhu?**
Demo version-la browser-laye dhaan. Real version-la Firebase illa
Supabase database-la routes, stops, bus location, trip history
ellame save aagum. Andha history vechu model innum accurate-a
predict pannum — adhu dhaan machine learning improvement.

**Q: Project-oda main advantage enna?**
Students stop-la nikka vendiya time kammi aagum, bus miss panna
maataanga, class-ku late aaga maataanga. College office-kum endha
bus delay nu easy-a theriyum.

**Q: Future-la enna add pannuveenga?**
Real GPS tracking, student login with their own boarding stop,
delay notification, parent alert, admin dashboard for transport
office, and a mobile app.

## Campus observation checklist

- [ ] Bus bay / boarding stop-la short video clips (permission ketu)
- [ ] 2–3 classmates kitta bus problem pathi discussion
- [ ] 10 students chinna survey: bus miss pannirukeengala? evlo neram wait pannuveenga?
- [ ] Peak time crowd photo/video
- [ ] Route names and boarding stops list collect pannunga

## OBS video flow (5–7 minutes)

1. Face camera corner-la visible-a vechu intro (30 seconds)
2. Campus observation clips + classmates discussion (1–2 minutes)
3. Problem explanation with survey numbers (1 minute)
4. Website live demo (2 minutes)
5. Slides summary (1 minute)
6. Learning outcomes + AI declaration (30 seconds)

Upload: YouTube Unlisted/Public — teacher instruction follow pannunga.

## AI declaration (sample)

"We used AI tools ethically for idea generation, research and code
assistance. The campus observation, problem selection, testing and
presentation were done by our team."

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
