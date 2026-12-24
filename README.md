# Viva Machine

**https://amogh-code.github.io/viva-machine/**

A spoken exam that keeps asking why, in ten Indian languages and English. A wooden doll asks how something everyday works. Each answer you give is strung up as a machine of lacquered wheels and cotton cords. If your idea is wrong she runs your machine, and you see a world where wet weather dries clothes faster.

![Home](pictures/start.jpg)

| Cord | Means |
|---|---|
| Open | the two things go up and down together |
| Crossed | one goes up, the other goes down |
| Cut | no effect |

Six machines: drying clothes, a loaded boat, a swing, a sitar string, a bulb, a pressure cooker.

| Page | What it is |
|---|---|
| `index.html` | Home: what a viva is, our take, three small windows that run, one guess |
| `product.html` | what you do and what you get, with real screenshots in each of the eleven languages |
| `about.html` | why it exists, our take, what it cannot do |
| `made.html` | the method taken apart so you can poke it, what was checked, what we chose and what it cost. English only |
| `play.html` | the machine itself. `?m=swing` picks a machine, `?go=exam` starts the questions, `?l=ta` picks a language |

On a laptop: 1 to 4 choose, Enter goes on, S speaks, T types, M turns her voice on, Escape leaves. On a phone everything sits under the thumb. Her voice is off until you ring the bell.

![A wrong idea, running](pictures/wrong.jpg)

## How it thinks

There is no language model in it, and nothing is sent to a server.

1. **Every possible student** (`src/mind.js`). A machine with five cords has 4⁵ = 1,024 possible students: each cord can be open, crossed, cut or unknown in your head. All of them are kept, at three levels of carelessness, and every answer reweighs them by Bayes’ rule. The bead curtain shows how many are still likely.
2. **The next question** (`src/exam.js`) is the one with the highest expected information gain, with a small push towards short questions.
3. **A wrong answer** starts *tarka*: the examiner strings your cord, runs the machine and asks whether you have ever seen that happen. Other moves: ask for the reason, claim that another student said the opposite, point out that two of your answers cannot both be true.
4. **Reading an answer** (`src/hear.js`, `src/phon.js`). All nine Indian scripts and Roman typing are mapped to one coarse sound alphabet. Word lists for each language find the direction, negation, “no difference” and “because”. The part that only repeats the question is cut away. If words were lost, the whole sound is held against the possible answers. If it is still unsure, it asks again.
5. **Listening** (`src/ear.js`). The Shruti speech model runs in the browser in a worker. It is downloaded only if you press Speak (about 70 MB, kept for next time).

## Checks

```
node tools/build-content.mjs     # content/*.txt -> data/*.json, stops if any phrase is missing
node --test test/*.test.mjs      # 23 tests
node tools/simulate.mjs 40       # question choice against random questions
node test/pages.mjs [address]    # every page, button and toy at seven screen sizes, by mouse, touch and keyboard
node tools/pictures.mjs          # plays the exam and retakes the screenshots
```

| Check | Result |
|---|---|
| Every single wrong belief, on every cord of every machine, held by an otherwise perfect student | all found and mended |
| Cords known after 10 questions, made-up students with 10% slips | 90.5% (random questions 81.8%, straight down the list 86.7%) |
| Wrong ideas found in 240 whole exams with made-up students | 99.7%, with 10.7% of sound ideas also questioned |
| The first 102 everyday answers written for the test, in 11 languages | 89 read correctly at first, all after fixing the 13 misses |
| Standard answers spoken by a computer voice, heard and then understood, 11 languages | 724 of 737 (Punjabi is weakest, 58 of 67) |
| Listener on 10 real recordings per language ([FLEURS](https://huggingface.co/datasets/google/fleurs)) | 6 to 16% of letters wrong |

## Limits

- Six topics only. It cannot follow an idea that has no wheel.
- The Indian language text was written by machine and has not been checked by native speakers. Corrections are welcome in `content/*.txt`.
- It has not been tried with a class.
- The wheels show direction, not amount.
- Tried in Chromium at laptop, tablet and phone sizes. Not tried on a real phone, in Safari or in Firefox.

## Change it

Everything the examiner says and understands is in `content/` (`start.txt` holds the words of the pages), one row per phrase and one column per language. A machine is a list of wheels and signed links in `src/machines.js`, plus one drawing in `src/scenes.js`. `tools/render_voice.py` speaks the lines again.

## Credits

Speech model: [Shruti](https://huggingface.co/udgamlabs/Shruti-ONNX) (Apache 2.0). Voices: made with [AI4Bharat Indic-TTS](https://github.com/AI4Bharat/Indic-TTS) (MIT). Runtime: [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT). Fonts: [Baloo 2](https://github.com/EkType/Baloo2) family (OFL). Own code: MIT.
