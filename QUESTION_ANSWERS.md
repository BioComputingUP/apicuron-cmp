# Open Questions Answers

1. The global clause list is "per partner", the tool helps each partner share data to APICURON ensuring they have given the right permissions. The partner hosts it and is master of their data in that context
2. The GET /consent shouldn't be public, it should be Admin only (there's already an auth check there)
3. Implement the right webhook setup, that's missing. The feature should only be usable by the Admin.
4. Yes, focus on <ac-consent-gather> Suggest alternative components that may fit the use case.
5. Yes
6. Yes, Ensure alignment, prepare a production build
7. The widget.js should be served by the backend, (ideally it should avoid a server version mismatch, hence the linked source) Idk how to set that up, pick a strategy to handle that.
8. Yes, document that in the setup to allow partners to run it
9. Add the switch in a config, document it for development guidelines not for production usage
10. Nothing to answer here
11. Yes, maybe an easier command can be added to run for convenience during setup
12. Yes, use the GitHub link from this repository
13. The audiences are (b) and (c). Create separate docs browsing flows for both of them
14. Adjust for alignment
