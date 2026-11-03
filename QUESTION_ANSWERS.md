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


# Follow up answers from Section 7

REL-1 P1: Set License to GPL
REL-2 P1: Okay, leave as-is. I'll deal with it later
DB-1 P2: Elaborate on the options, explain pros and cons for the decision
FE-5 P3: Fix it.
BE-11 P3: Run eslint on the codebase, ensure you're using the right eslint config. Adjust it if necessary to meet quality standards
E2E-1 P3: The .env contains credentials for a sandbox orcid. They can be used to test, does that answer you ?
