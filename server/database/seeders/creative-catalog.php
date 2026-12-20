<?php

return [
    [
        'title' => 'The Art of Seeing', 'category' => 'Photography', 'image' => 'photography',
        'instructor' => 'maya', 'level' => 'beginner', 'price' => 0,
        'description' => 'Build a small documentary photography series using available light, deliberate framing, and a consistent point of view. Photograph one familiar place three ways, then edit your strongest frames into a sequence that can stand on its own.',
        'lessons' => [
            ['Read the light', 'Choose a subject next to a window. Before touching the camera, trace where the shadow begins and notice whether its edge is hard or soft. Photograph the subject from the light side and the shadow side, exposing for the same point in each frame. Compare how the direction changes the apparent shape.'],
            ['Choose your frame', 'Make a wide frame that locates the subject, a middle-distance frame that shows the relationship to the space, and a close detail. Move your feet before changing focal length. Check all four edges of each frame for objects that pull attention away from your subject.'],
            ['Build a photo series', 'Print or thumbnail your frames at the same size. Open with an image that locates the viewer, then use a change in scale to carry them deeper into the scene. Remove one image if another already makes the same point.'],
        ],
        'quiz' => ['What usually makes a shadow edge softer?', 'A larger apparent light source', 'A shorter shutter speed', 'A smaller apparent light source'],
        'project' => ['A place in five frames', 'Submit five photographs of one place, sequenced from opening to closing frame. Include a short note on where you placed the main subject and why you kept the final image.'],
    ],
    [
        'title' => 'Cinematic Filmmaking', 'category' => 'Filmmaking', 'image' => 'filmmaking',
        'instructor' => 'andre', 'level' => 'intermediate', 'price' => 49,
        'description' => 'Plan and shoot a narrative scene with a small crew. Use blocking, screen direction, and purposeful coverage to carry a performance from the storyboard through the final cut.',
        'lessons' => [
            ['Block the scene for camera', 'Rehearse the scene without equipment and mark the moment each character changes their mind. Choices about distance, eye line, and position should support that turn. Sketch the camera axis once the movement feels natural.'],
            ['Plan coverage that cuts', 'Start with a wide shot that establishes geography. Plan closer shots around decisions and reactions instead of filming every line at every angle. Record the direction of a recurring movement on your shot list.'],
            ['Direct a short scene', 'Shoot the simplest usable version first. After capturing the key reaction, record thirty seconds of room tone and any inserts the editor cannot build from the wide shot. Watch a rough assembly for continuity before releasing the location.'],
        ],
        'quiz' => ['What should a wide establishing shot usually make clear?', 'The relationship between characters and their space', 'The final playback speed', 'The color temperature of every lamp'],
        'project' => ['A scene with a turning point', 'Submit a 45–90 second scene, a floor plan showing the camera axis, and a marked shot list. Identify the cut that makes the emotional turning point clear.'],
    ],
    [
        'title' => 'The Editor’s Eye', 'category' => 'Editing', 'image' => 'editing',
        'instructor' => 'juno', 'level' => 'beginner', 'price' => 35,
        'description' => 'Turn a folder of rushes into a short film with a point of view. Learn video editing from selects and continuity through sound bridges, rhythm, and a clean final export.',
        'lessons' => [
            ['Organize your selects', 'Make bins by scene or idea and mark usable moments instead of trimming every shot immediately. Build a selects sequence in source order so useful context stays visible. Duplicate the sequence before rearranging it.'],
            ['Cut on movement', 'Find an action that appears from two angles. Try cutting before, on, and after the peak of the gesture, then compare where the viewer’s eye lands. Use the cut that best carries attention through the action.'],
            ['Refine the rhythm', 'Watch the cut once without sound to find redundant images. Listen again with your eyes closed to spot abrupt changes in ambience. Apply short sound overlaps only where keeping the space continuous serves the sequence.'],
        ],
        'quiz' => ['What often makes action read continuously across an angle change?', 'Matching the phase and direction of the action', 'Speeding up the incoming shot', 'Adding a transition between each shot'],
        'project' => ['One action, two cuts', 'Export two versions of the same 30–45 second sequence with different rhythms. Explain one edit that changed the viewer’s interpretation.'],
    ],
    [
        'title' => 'Color as Story', 'category' => 'Editing', 'image' => 'color',
        'instructor' => 'juno', 'level' => 'intermediate', 'price' => 59,
        'description' => 'Use color grading to support the emotional arc of a scene. Balance exposure, match shots, and build a restrained look that holds together across skin tones and lighting changes.',
        'lessons' => [
            ['Balance before styling', 'Set the input color space for each clip, then correct exposure and white balance. Use a waveform to judge where important values sit and check a neutral object when the scene contains one. Keep corrective work separate from the look.'],
            ['Match the scene', 'Pick an anchor shot with the clearest lighting and comparable skin or neutral surfaces. Compare adjacent shots on a split screen. Correct obvious exposure and color mismatches before adding a common look.'],
            ['Build a restrained palette', 'Choose one relationship to emphasize, such as cool shadows against warm practical lights. Toggle the grade against the balanced image, then check that important objects remain readable at the intended viewing size.'],
        ],
        'quiz' => ['When should you fix white balance in a typical grading workflow?', 'Before applying the creative look', 'After the final export', 'Only after adding film grain'],
        'project' => ['Two moods, one scene', 'Grade three adjacent shots for two distinct moods. Submit paired stills and explain which luminance or hue relationship drives the difference.'],
    ],
    [
        'title' => 'Shape the Light', 'category' => 'Photography', 'image' => 'lighting',
        'instructor' => 'maya', 'level' => 'intermediate', 'price' => 39,
        'description' => 'Make dimensional portraits with one light and a modest kit. Practice light placement, negative fill, background separation, and simple adjustments you can repeat on location.',
        'lessons' => [
            ['Separate size from distance', 'Place a diffused light close to your subject and note the shadow edge and brightness falloff. Move it farther away and compensate for exposure. Compare the edge and how much light now reaches the background.'],
            ['Work with one key light', 'Move a single key around the subject in small increments. Watch the nose and cheek shadows before adjusting output. Add a white card for fill or a dark surface to reduce bounce only after the direction works.'],
            ['Control the background', 'Move the subject away from the wall and compare the resulting separation. Angle the light so less of its beam strikes the background. Record the subject distance and light direction so you can repeat the setup.'],
        ],
        'quiz' => ['What does negative fill do?', 'Reduces bounced light on the subject', 'Adds light behind the subject', 'Raises the camera’s exposure'],
        'project' => ['One light, three portraits', 'Make three portraits with the same key light. Submit the images with a simple overhead diagram for each lighting position.'],
    ],
    [
        'title' => 'Street Photography on Mobile', 'category' => 'Photography', 'image' => 'mobile',
        'instructor' => 'maya', 'level' => 'beginner', 'price' => 0,
        'description' => 'Build a street photography essay with the camera you already carry. Learn exposure lock, pre-framing, and respectful ways to work in public while following light, gesture, and repetition.',
        'lessons' => [
            ['Lock focus and exposure', 'Pick a plane where the subject is likely to pass. Lock focus and exposure on that plane where your camera app supports it, then protect important highlights. Shoot a brief comparison using automatic exposure to see what changes.'],
            ['Wait inside the frame', 'Choose a scene with simple geometry and compose before anyone enters it. Watch how different gestures alter the balance. Give people space, and ask permission before making identifiable close portraits.'],
            ['Edit a street sequence', 'Group images around a visual thread such as repeating color, reflections, or hands. Vary frame distance so the sequence does not feel repetitive. Export a small set at consistent proportions for easier review.'],
        ],
        'quiz' => ['Why lock exposure while waiting for a subject?', 'To keep brightness from shifting as the subject enters', 'To increase the lens focal length', 'To make reflections disappear'],
        'project' => ['A corner at two times', 'Photograph the same corner at two times of day. Select four images that show the effect of changing light or movement, and write a one-sentence caption for each.'],
    ],
    [
        'title' => 'Shoot a Story in 30 Seconds', 'category' => 'Storytelling', 'image' => 'content',
        'instructor' => 'andre', 'level' => 'beginner', 'price' => 29,
        'description' => 'Practice visual storytelling in a vertical frame. Build a readable opening image, a clear change in the middle, and an ending that pays off the setup in just thirty seconds.',
        'lessons' => [
            ['Open on an action', 'List three visible ways to introduce your subject without explaining them in dialogue. Try the clearest action in the first shot. Keep the essential part of the frame away from where interface elements may cover it.'],
            ['Give the story a turn', 'Use three beats: expect something, see it change, and feel the result. Connect those beats through cause and effect rather than making a series of unrelated shots. Read the outline aloud before shooting.'],
            ['Finish for the phone', 'Review the export on a phone at normal viewing distance with the sound muted. Add concise captions when speech carries meaning and verify they stay visible long enough to read. Trim any shot that does not change what the viewer knows.'],
        ],
        'quiz' => ['What gives a thirty-second story a clear middle?', 'A visible change that follows from the opening action', 'A new typeface halfway through', 'A longer introduction with more backstory'],
        'project' => ['Thirty seconds, three beats', 'Deliver a vertical video with an opening action, a change, and a payoff. Include your three-beat outline and a sentence naming what you removed in the edit.'],
    ],
    [
        'title' => 'A Creative Identity', 'category' => 'Content Creation', 'image' => 'branding',
        'instructor' => 'andre', 'level' => 'all_levels', 'price' => 0,
        'description' => 'Build a focused portfolio that communicates the work you want to make next. Edit your content creation projects into concise case studies with a consistent visual voice.',
        'lessons' => [
            ['Define your point of view', 'Describe the subjects, working conditions, and visual choices that repeat in your strongest work. Use examples to ground the observation. Turn one recurring choice into a practical criterion for your next project.'],
            ['Edit a concise portfolio', 'Choose an opener that represents the work you want more of. Follow it with contrasting examples that still share a point of view. Give each case study one clear role, and remove work that duplicates it.'],
            ['Write the project notes', 'Use a short brief, a decision you made, and a visible result. Describe your role accurately and credit collaborators. Read the entry with the images in order to make sure neither repeats what the other already explains.'],
        ],
        'quiz' => ['What usually makes a portfolio feel more coherent?', 'Selecting work around a clear point of view', 'Including every draft and alternate image', 'Giving each project an unrelated visual style'],
        'project' => ['Three projects, one point of view', 'Submit a three-project portfolio outline, cover image for each project, and a 60–90 word introduction that connects them.'],
    ],
];
