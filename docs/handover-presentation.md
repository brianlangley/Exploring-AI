# Handover: "Exploring LM" presentation

## Context for Claude

Student project for Inholland Exploring AI 2026/27 about **LM Studio** (running AI models on your own computer). Not affiliated with LM Studio or Element Labs. Built as a Nuxt website with a 3D presentation route at `/intro`: one step is one screen, like slides, controlled with arrow keys or a clicker. The site is bilingual (English and Dutch). A helper character, Floppy (a floppy disk), gives a tip per step.

Story line: history of AI with a security lesson per era, then what LM Studio is, a live demo, security, costs and verdict.

3D places: a dark room with a terminal (intro and end), a history road, a PlayStation 3 server room, a desk with a computer, and a quantum lab.

Below: what each of the 20 slides shows, and what the presenter says.

## Slides

### 1. Intro
**On screen:** Dark room, terminal reads "> CAN MACHINES THINK? PRESS ENTER".
**Say:** "Can machines think? Alan Turing asked that in 1950. Today a machine can answer you from your own laptop. Let's see how we got there, and what it means for your security."

### 2. Enigma (1932–1945)
**On screen:** Working Enigma keyboard and a crib puzzle (slide WETTERBERICHT along a coded message). Who broke it: Rejewski, Poland, Turing and Bletchley Park.
**Say:** "Enigma is the most famous code ever broken. A letter never became itself, and that flaw helped. But the real weak spot was people: predictable messages and lazy keys. That theme comes back all presentation."

### 3. 1950: The Turing test
**On screen:** Plugboard computer. How the test works; 73% picked GPT-4.5 as the human in a 2025 study. CAPTCHA and scams.
**Say:** "Turing's test: can a machine pass for human in a chat? Now it often can. So don't ask 'does this sound human?', ask 'can I check this another way?'"

### 4. 1966–1997: ELIZA and Deep Blue
**On screen:** First chatbot; Deep Blue beats Kasparov 3.5–2.5; 1988 Morris worm.
**Say:** "ELIZA mostly repeated your own words, yet people told it secrets. Deep Blue needed a room of hardware to do one thing. Trusting too easily and weak passwords are older than the web."

### 5. 2008–2010: PlayStation 3
**On screen:** Room of consoles. US Air Force linked 1,760 PS3s; in 2008 about 200 PS3s broke MD5 certificates; Sony removed Linux support by update.
**Say:** "Game consoles became a supercomputer. About 200 were enough to fake a certificate browsers trusted. Cheap computing power helps attackers too, and if you build on someone else's product, their update is your risk."

### 6. 2012: AlexNet
**On screen:** Neural network on 2 gaming graphics cards; 15.3% errors against 26.2%. 25 GPUs guessing 350 billion passwords per second.
**Say:** "Computers learned to see, on gaming graphics cards. The same cards crack passwords. Use a long password and a second login step."

### 7. 2022: ChatGPT
**On screen:** About 100 million users in 2 months; your text goes to a data centre. 2023 chat leak and Samsung source code.
**Say:** "AI went mainstream, in the cloud. Your question travels to someone else's computer. Ask yourself: would I send this text to a stranger?"

### 8. 2026: Local AI
**On screen:** Desk with computer. 7 GB model, € 0 per question, no internet needed. Harmful models found on Hugging Face.
**Say:** "Now it runs on your desk: free, offline, private. But you are now the security team, and a download can be a trap."

### 9. What it is
**On screen:** LM Studio (version 0.4.29) on your laptop against cloud AI; Bionic agent app.
**Say:** "LM Studio is a desktop app to download and chat with open models. Local means your text stays with you. Note: Bionic can also use paid hosted models, and then data does leave your device."

### 10. Your device
**On screen:** Device check: RAM and graphics sliders; which models run well, slowly or not at all.
**Say:** "Memory decides almost everything: the whole model has to fit. This check runs in your browser and sends nothing."

### 11. Models
**On screen:** Model picker with size and capability filters, badges based on your device.
**Say:** "Pick a model that fits. Qwen3.5 9B is about 7 GB, around 4,750 floppy disks. Some open models are far too big and only run in the cloud."

### 12. Demo
**On screen:** Simulated computer: download, install, pick a model, load, chat, start the server. → does the next action.
**Say:** "This is a simulation, not the real app. Download, install, choose a model, load it, ask a question. Then one switch gives you a local server that speaks the OpenAI API, so your own apps can use it."

### 13. Security
**On screen:** "Who can reach your AI?" switches (network sharing, authentication); three patched CVEs; five-step checklist.
**Say:** "Local is not the same as secure. Share the server without a key and anyone on the wifi can use it. There were real holes, fixed in newer versions, so update."

### 14. Hidden order (prompt injection)
**On screen:** CV with invisible white text telling the AI to hire the candidate.
**Say:** "You see a weak CV. The AI also reads a hidden order and obeys it. This is prompt injection. Give models few rights and let a person approve anything that sends, deletes or pays."

### 15. Quantum
**On screen:** PGP and public/private keys; RSA against ML-KEM with a quantum computer switch.
**Say:** "Large quantum computers don't exist yet, but data stored today could be opened later. New locks are already in use. And still, people stay the easiest way in."

### 16. Costs
**On screen:** Free, Plus, Pro, Enterprise plans and hidden costs.
**Say:** "Since July 2025 it is free for work too. You pay only for hosted models. The real costs are hardware, electricity and your time."

### 17. Verdict
**On screen:** Strengths, weaknesses, good fit, bad fit.
**Say:** "Great for private documents, offline work and students. Not for frontier quality or a weak 8 GB laptop."

### 18. Alternatives
**On screen:** Table: LM Studio, Ollama, Jan, GPT4All, llama.cpp, cloud chatbots.
**Say:** "LM Studio is not the only option. Ollama, Jan and GPT4All are free and open source. LM Studio is only partly open source, but easy to use."

### 19. Build further
**On screen:** LM Link, offline smart home with Raspberry Pi, local server, llmster, MCP and SDKs.
**Say:** "It is more than a chat app. Your PC can serve your phone, your smart home or your own code."

### 20. End
**On screen:** Back to the terminal: "> AI IS LOCAL NOW." with links to the site.
**Say:** "AI is local now. Local gives you control, and control is responsibility. Questions?"
