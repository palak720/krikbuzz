# Architecture

One Node service serves the React build, the REST API and the WebSocket hub.

    simulator -> save ball (MongoDB) -> hub -> all sockets
                                        `-> AI commentary (not awaited)

## Missed balls on reconnect
The client remembers its last `seq` and sends it as `since`. The server first
subscribes the socket and buffers live balls, then sends stored balls after
`since`, then the buffer. A per-client `seq` check drops duplicates.

## Data
`balls` has a unique index on (matchId, seq) and keeps a score snapshot and the
simulator state, so a restart resumes the match. Balls expire after one day.
`predictions` has a unique index on (user, match, game, innings, over).

## Predictions
Only the next over is open. Predictions and ball generation share one queue,
so an over cannot start while a prediction is being saved.

## No invented stats
The model only picks a question type. Code computes every number from stored
balls, otherwise the request is refused. AI commentary containing digits is
rejected.

## What breaks first at 100,000 fans
1. One process sending every ball to every socket (CPU and memory); each
   message is also serialised once per client.
2. A reconnect storm, because every replay is a database query.
3. The single prediction queue, and leaderboard aggregation on each over.
4. Rate limits are in memory, so they do not work across instances.

Next: several hub instances with Redis pub/sub, one simulator only, serialise
once, keep recent balls in memory, cache the leaderboard.
