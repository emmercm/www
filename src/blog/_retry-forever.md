---

title: Why Not Retry Forever?

---

If there is no difference between retrying a request for 10 minutes

Why would your event consumer only retry for 10 minutes if it could retry for days without causing a correctness problem?

(A reason why you might not is retries might block the head of the queue)
<!--stackedit_data:
eyJoaXN0b3J5IjpbMjA3NDAyMzA2NCwyOTEwMzk2MzksNTg1NT
gwMjU3XX0=
-->