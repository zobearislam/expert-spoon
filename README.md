Facebook video pipeline
Twice a day GitHub Actions: reads Page analytics -> Claude picks topic and writes script -> voiceover (edge-tts) -> three.js frames via headless Chrome -> ffmpeg mp4 -> uploads as a Reel scheduled for the next 12:00am / 6:00pm slot.
Setup
Create a private GitHub repo with these files. Run npm install locally if you want to test.
Meta: create an app at developers.facebook.com, add your Page, and generate a long-lived Page access token with pages_manage_posts, pages_read_engagement, read_insights (publishing may need app review; in Development mode it works for Pages you admin).
Repo Settings -> Secrets: ANTHROPIC_API_KEY, FB_PAGE_ID, FB_PAGE_TOKEN.
Edit TZ_NAME in .github/workflows/post.yml.
Test: DRY_RUN=1 npm start (needs ffmpeg + pip install edge-tts), or run the workflow manually.
Things to verify
Reels API flow and SCHEDULED state: check Meta's current "Reels Publishing" docs.
View metric: default blue_reels_play_count; override with env FB_VIEW_METRIC if Meta renamed it.
Reels must be 9:16, 3-90 seconds (the script rejects >88s).
Swap template/scene.html for your own three.js scenes (e.g. Everwinter): keep window.init(scenes,w,h) and window.renderAt(t); rendering is frame-stepped so it stays deterministic.
Videos only count toward steering after they publish and views is filled on a later run.
