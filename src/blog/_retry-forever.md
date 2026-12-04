---

title: Why Not Retry Forever?

---

If there is no difference between retrying a request for 10 minutes and 10 hours, why wouldn't you retry it for 10 days or longer?

My current team at work is responsible for a lot of data ingestion, much of it coming through streams. Many of these microservices look similar:

1. Do some basic validation on the data
2. Upsert the data to a data store, protecting against out-of-order updates with timestamps or optimistic locking
3. Do some processing, likely emitting side-effects if the new data is meaningfully different from the previous

The data store and downstream services can have an outage at any time, and they do. Consumed messages that fail to process are negatively acknowledged, such that they will be retried.

Ignoring the fact that these microservices aren't allowed to fall too far behind because they have latency [SLOs](/blog/slis-slos-and-slas-what-are-they) to uphold, it doesn't matter if they have a max retry window of 10 minutes, 10 hours, or 10 days. The microservices protect against out-of-order updates, so retries remain safe forever.

We have planned for realistic failure, and the system will autorecover without human intervention. The on-call engineer will be [paged on high latency that may be customer-visible](/blog/alert-on-symptoms-not-causes), and while some work may be required to mitigate the downstream outage, the remediation of processing the updates will be automatic.

So I've found myself saying out loud:

> If it is always safe for your system to retry processing, why not retry forever, or at least a very long time?

## When it's not safe

Some examples of when you _wouldn't_ want to retry forever are:

- **If your safety comes from queue ordering guarantees.** If your microservice can't protect against out-of-order updates on its own and it relies on your message queueing service to maintain a strict order, then retrying forever would leave you vulnerable

I recently created a service that:

1. Consumes object updates from a queue.
2. Upserts the object to a data store if it is newer than what exists (if anything), returning the previous value.
3. Compares the new object state against the previous state.
4. Performs some processing

Why would your event consumer only retry for 10 minutes if it could retry for days without causing a correctness problem?

(A reason why you might not is retries might block the head of the queue)
<!--stackedit_data:
eyJoaXN0b3J5IjpbMTI0NzI4OTkyNCwyOTEwMzk2MzksNTg1NT
gwMjU3XX0=
-->