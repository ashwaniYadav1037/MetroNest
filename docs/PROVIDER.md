# Square Yards integration

- Official read-only MCP: https://sy-mcp.squareyards.com/docs
- Public-distribution rights are not established. Do not enable without provider permission for displaying data in MetroNest. Contact connect@squareyards.com.
- Once authorized, set `SQUARE_YARDS_PUBLIC_DISPLAY_AUTHORIZED=true` in server environment, redeploy, and verify a single on-demand search.
- Requests are scoped to apartments for rent in a user-entered locality/city with budget and bedrooms. Results require numeric rent, bedrooms, provider listing URL, city and locality. Unknown costs remain unknown. Invalid and duplicate entries are omitted.
- Results are temporary browser state, not inserted into the shared PostgreSQL catalog. Database imports remain available for separately licensed feeds. No bulk crawler or background polling.
- Provider endpoint timed out during the initial connectivity check. Integration is covered by mock transport/validation tests, not represented as live verified.
