# forge-ai-studio
forge-ai-studio

[ ] Document hardware and KVM requirements
[ ] Set up Linux development host
[ ] Install and validate Firecracker
[ ] Create minimal Linux guest image
[ ] Implement Rust host manager
[ ] Implement sandbox provisioning API
[ ] Implement guest agent and communication
[ ] Implement isolated networking and firewall policies
[ ] Implement filesystem and artifact persistence
[ ] Implement resource quotas and cleanup
[ ] Implement snapshots and restoration
[ ] Implement automated isolation and security tests
[ ] Integrate sandbox manager with Forge projects

Priority	Action	Decision
1	Test Firecracker v1.19.0 against the host-manager design	Experiment
2	Build a repeatable model benchmark for Astra, Claude, and Gemini	Roadmap
3	Test pgvector 1.0.0 index correctness before adoption	Experiment
4	Add OpenTelemetry-compatible agent and sandbox telemetry	Roadmap
5	Test Gemini persistent environments behind an adapter	Experiment
6	Evaluate vLLM only when suitable GPU hardware is available	Monitor
