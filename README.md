A2DSA — Universal AI Learning Companion ("Teach, Don't Tell")
1. The Problem

When students use normal AI chatbots to study coding or Data Structures & Algorithms (DSA), the AI usually dumps the final answer right away. That hurts real learning because:

Students skip the step-by-step thinking process and miss how boundaries, edge cases, or bugs work.
Generic chatbots can miscalculate array indices or middle elements during Binary Search traces.
Standard tutor apps are often rigid—limited to one language, one hardcoded question, or lacking voice input and live visualizations.
2. Our Solution

A2DSA is a student-first, interactive coding and DSA learning platform designed around "Teach, Don't Tell". Instead of spoiling answers immediately, it guides students step-by-step with encrypted rubrics, strict hint limits, live algorithm animations, a universal Binary Search solver, and a voice-powered AI assistant.

3. Complete Working (How It Works End-to-End)
Landing Page & Quest Selection
Students land on a clean dashboard with 4 ready-to-play sample quests (Binary Search Trace in Pseudocode, Python: Reverse a String, C++: Pointers & Dereferencing, and Java: Debug Array Sum Loop) across 4 learning modes: Explain & Trace, Write Code, Debug Snippets, and Predict Output.
Create Your Own Problem (Student Mode)
Students can paste any coding, debugging, SQL, complexity, or DSA problem in 11 languages (C, C++, Java, Python, JavaScript, C#, Go, Rust, SQL, Pseudocode, Other) and jump straight into guided practice—without any Teacher view or spoiler panels.
Socratic Tutoring Arena (/api/session + /api/turn)
Every session creates an AES-256-GCM encrypted token (2-hour expiry) containing the rubric and hidden reference answer so answers cannot be read in the browser before reveal.
When the student submits an explanation, trace, or code:
Stage A (Assessment): Gemini evaluates the answer against every rubric item.
State Machine: Enforces a strict limit of 4 turns, up to 3 progressive hints, and 1 neutral clarification in application code.
Stage B (Response) + Leak Guard: Replies in the student's natural language while blocking protected answer facts and worked tables before reveal.
Fallback Mode: If the AI provider is unavailable, a rule-based fallback keeps the session running with the same turn and hint limits.
At completion, students receive a mastery badge (Demonstrated Understanding, Developing, or Getting Started), the worked solution, and an interactive Play Search / Next Step array trace replay (when applicable).
Universal Binary Search Solver (/api/solve-binary)
Solves any binary search question instantly:
Deterministic Engine (exact index/step trace, zero hallucination) for: Standard Search, Missing Target (-1), First Occurrence (Lower Bound), Last Occurrence (Upper Bound), Search Insert Position, Rotated Sorted Array Search, Minimum in Rotated Array, Peak Element, and Integer Square Root.
AI Word-Problem Solver for answer-space and complex problems (such as Koko Eating Bananas), showing Big-O time/space complexity, step-by-step trace table, animated array tiles, and runnable code in Python, JavaScript, C++, or Java.
AI Chat Assistant & Voice Commands (/api/chat)
A ChatGPT-style assistant where students can ask any general or coding question, copy syntax-highlighted code blocks, or toggle Read Aloud.
Live Voice Input & Commands (Web Speech API): Students can click Voice, speak their question or solution directly into the chat box as a live transcript, and use voice commands:
"analyze solution" (or "analyse my solution" / "check my solution"): automatically sends the spoken or typed solution for correctness, edge-case, Big-O complexity, and improvement analysis.
"send message", "clear input", "clear chat", and "stop listening".
4. Key Highlights & Safety
No Server Code Execution: Student code is evaluated logically—never executed on the server.
Privacy & Security: Encrypted session tokens, input sanitization, prompt-injection guards, and per-IP rate limiting.
Responsive Light & Dark UI: Teal/Cobalt/Amber palette, custom illustrations, sound toggle, and mobile-friendly layout.
5. Live Deployment & Source Links
Live Web App (Netlify): https://a2dsa.netlify.app
GitHub Repository: https://github.com/Aryanngarg/A2DSA-promptwar
