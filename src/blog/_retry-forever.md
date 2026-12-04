---

title: Why Not Retry Forever?

---

here is no difference between retrying a request for 10 minutes and 10 hours, wWhy wouldn't you retry it for 10 days or longer?

My current team at work is responsible for a lot of data ingestion, much of it coming through streams. Many of these microservices look similar:

1. Do some basic validation on the data
2. Upsert the data to a data store, protecting against out-of-order updates with timestamps or optimistic locking
3. Do some processing, likely emitting side-effects if the new data is meaningfully different from the previous

The data store and downstream services can have an outage at any time, and they do. Consumed messages that fail to process are negatively acknowledged, such that they will be retried.

Ignoring the fact that these microservices aren't allowed to fall too far behind because they have latency [SLOs](/blog/slis-slos-and-slas-what-are-they) to uphold, it doesn't matter if they have a max retry window of 10 minutes, 10 hours, or 10 days. The microservices protect against out-of-order updates, so retries remain safe forever.

We have planned for realistic failure, and the system will autorecover without human intervention. The on-call engineer will be [paged on high latency that may be customer-visible](/blog/alert-on-symptoms-not-causes), and while some work may be required to mitigate the downstream outage, the remediation of processing the updates will be automatic.

So I've found myself saying out loud:

> If it is always safe for your system to retry processing, why not retry forever, or at least a very long time?

I value systems that value my time by [not requiring more attention than necessary](/blog/i-dont-want-to-have-to-think-about-it).

## When it's not safe

Some examples of when you _wouldn't_ want to retry forever are:

- **If your safety comes from queue ordering guarantees.** If your microservice can't protect against out-of-order updates on its own and it relies on your message queueing service to maintain a strict order, then retrying forever would leave you vulnerable to poison messages. To protect against this, you may want to consider a [dead letter queue (DLQ)](/blog/what-is-a-dead-letter-queue).

(A reason why you might not is retries might block the head of the queue)
<!--stackedit_data:
eyJoaXN0b3J5IjpbMTY5NTIzODM2MywtMTU1ODE5MDI2LDI5MT
AzOTYzOSw1ODU1ODAyNTddfQ==
-->