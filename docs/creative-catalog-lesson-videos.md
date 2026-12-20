# Creative catalog lesson videos

Five existing lessons in the local `trenedu` database now have YouTube video IDs. The update matched each lesson by course slug, lesson position, and title. The database contains the same 24 lessons.

| Course | Lesson | YouTube video |
| --- | --- | --- |
| The Art of Seeing | Read the light | `TZ-0_bSdpUI` |
| Cinematic Filmmaking | Block the scene for camera | `iW0bKUfvH2c` |
| The Editor’s Eye | Cut on movement | `FVR8zz8ci2k` |
| Color as Story | Balance before styling | `OrEcXbET1Y4` |
| Shape the Light | Work with one key light | `fM6ADmsuYhU` |

The catalog definition and replacement seeder retain these IDs if the local catalog is rebuilt. To check the change, sign in as an enrolled student and open the lesson from the course. The existing player uses the YouTube ID returned by the authenticated lesson detail endpoint.

Verified all five authenticated lesson responses. Clicked Play inside Read the light in Chrome and confirmed that playback advanced. The targeted lesson and data suite passed 42 tests.
