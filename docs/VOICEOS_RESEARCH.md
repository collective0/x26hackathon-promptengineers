# How Turnover uses voice

VoiceOS Dictation turns speech into text. Desktop Agent Mode interprets requests and calls enabled tools, including a team's MCP server. VoiceOS supplies the agent for that workflow. Turnover supplies the property data and ROI calculation. The demo tools require no account credentials or model API key. [VoiceOS Agent Mode](https://www.voiceos.com/features/agent) · [Integration architecture](https://docs.voiceos.com/integrations/how-it-works)

VoiceOS Studio accepts an MCP server URL in its Custom integration composer. The local Turnover endpoint is `http://127.0.0.1:3000/api/voiceos/mcp`. The setup guide includes a ready-to-paste prompt and a folder option for installations that support local integrations. [Studio quickstart](https://docs.voiceos.com/integrations/quickstart) · [Turnover setup guide](../integrations/voiceos/README.md)

In the phone interface, Web Audio drives the sphere from microphone volume. The live demo records a short clip and transcribes it with Whisper.cpp on the host. An app running without that service can use browser speech recognition. Both methods send the resulting question to the same planner, and both require microphone permission and a secure origin. [Whisper.cpp server](https://github.com/ggml-org/whisper.cpp/tree/master/examples/server) · [Microphone access](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)

The team's Windows VoiceOS client imported the HTTPS MCP URL and displayed the native Turnover estimate card for the $10,000 question. The local checks cover MCP transport, calculations and result links. Spoken activation in the VoiceOS client is a separate check. Event eligibility remains a question for the organizers.
