---

title: Why Not Retry Forever?

---

If there is no difference between retrying a request for 10 minutes and 10 hours, why wouldn't you retry it for 10 days or longer?

I recently created a service that:

1. Consumes object updates from a queue
2. Upserts the object to a data store if it is newer than what exists (if anything), returning the previous value
3. Compares the new object state against the old

Why would your event consumer only retry for 10 minutes if it could retry for days without causing a correctness problem?

(A reason why you might not is retries might block the head of the queue)
<!--stackedit_data:
eyJoaXN0b3J5IjpbMTIwMzE0MDU1OSwyOTEwMzk2MzksNTg1NT
gwMjU3XX0=
-->