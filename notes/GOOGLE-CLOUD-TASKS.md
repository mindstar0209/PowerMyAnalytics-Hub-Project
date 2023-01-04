# Google Cloud Tasks

## Previous Tasks System

In V3, we manage the entire tasks system. This includes:

- Queue Maker: a periodic service to create tasks in the queue
- Scheduler: a realtime-database based service to manage tasks, move them from `queue` to `run`, or `run` to `failed`, or `failed` back to queue.
- Worker: a service that runs a specific task, and manges its errors, retries, and future executions (such as pagination, and async tasks)

## V4 Tasks System

For each tasks object (a single connector, monitor, etc), we manage a queue in Google Cloud Tasks.
This queue is created by `TODO`.

We have a single service called `get-tasks` that runs hourly, and is responsible for adding tasks to the queue.
In cases where we know about API limitations, such as rate limits, we can stager the tasks by execution time.

Google Cloud Tasks then manages the queue, and the workers. It calls `/task` to run a task using a POST request.
The task first asks - can I run? If yes, it runs, and if not, it retries later.
If the task fails, it retries it up to a specified limit.
If a task succeeds, it is deleted from the queue, and may create another task to follow (such as async tasks, or pagination).

By default, `TryAgainSoonError` is treated like any other error, and creates a backoff.
However, `UnrecoverableError` is treated as a "success", and the task is deleted from the queue (with an error status).
