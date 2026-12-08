---

title: How Do You Know It Worked?
tags:
- fundamentals
- observability
- testing

---

...and other questions to ask when you're rolling out a change.

## Personal story

I recently completed a migration project at work where my team was taking over and consolidating the responsibility of some data processing. Many different teams were ingesting and processing similar data from different sources in different services, leading to poor consistency and traceability. The primary team that's responsible for data ingestion at the edge also wanted to modernize their pipeline, so we worked together to define new, clearer boundaries between our systems.

A lot of business logic and data mapping code was shifted around. After months of iterating and shadow testing to make sure the new pipeline behaved like the old, we were ready to cut over. The new pipeline would take over the side effects from the old pipeline, such that downstream systems would be none the wiser. We had double and triple checked everything we could think of, and had caught several issues along the way that would have been customer-visible. The distributed nature of both of our systems made programmatic testing difficult, but shadow testing gave us [confidence](/blog/confidence-is-a-requirement) in a go/no-go decision.

We knew we had all the necessary [alerts](/blog/tag/alerting) in place in case something went wrong (immediately, or in the future), but we needed to answer:

> How do I know that the cut over actually happened, and that it happened _correctly_?

We had taken great care in testing the business logic, we had confidence in its correctness. We had also tested the cut over mechanics in a lower environment, but issues have a way of only showing up in production, so we needed a way to observe the cutover so we could roll back on any issues.

It wasn't enough to just instrument how many side effects of what types were being emitted before and after, we needed to observe if this cut over [caused customer-visible issues](/blog/alert-on-symptoms-not-causes). We needed to know what effect we were having on downstream, customer-visible teams. So we did that, we put together a dashboard of metrics emitted by those teams to make sure the cutover changed nothing.

The result? _We could validate that the cut over worked._



## TODO





## Risk management

But we knew for a long time how we were going to validate the cutover because the thought process required to produce that plan uncovered risks that we had to mitigate during testing. We knew what downstream teams used our output and how various issues (if it dropped data, duplicated data, or mapped data incorrectly) would affect customers. We thought through the second-order effects.

Mitigating these risks during testing gave us confidence that the cut over would work.

## Rollback plan

But if all of our testing and mitigation hadn't covered every edge case and we did observe something wrong, we had a rollback plan. We knew



- We knew what downstream teams used the output of the pipeline.
- We knew how data drops, duplication, or mapping issues would affect customers.



We thought through




## Second-order effects

We knew the cut over worked because we thought through the second-order effects. We thought through the indirect, knock-on, ripple effects of our change.

We thought through:

- What teams are using the data 

## TODO

Sometimes it's easy to know when you got something wrong: error metrics or error logs skyrocket, throughput or output plummets, or any number of other obvious signs. But those are the obvious failure paths, that's what your tests are already protecting against.

## End-to-end ownership

The main points that I want to get across are:

1. Validation is a required step of software delivery.
2. You need to think through second-order effects.

In my [second blog post ever](/blog/the-concept-of-deployments), I tried to harp on the importance of knowing what you're doing before you do it. Push-and-pray is not a real strategy. Further, you need to validate your changes before notifying stakeholders or customers or you reputational damage.

This might feel obvious

End-to-end ownership
<!--stackedit_data:
eyJoaXN0b3J5IjpbMjc2MDg0OCwtMTcwMDg2MTE0OSwxMjIyMD
cyOTIxLC0xMzcwNDU1NTIwLDI4MTk3ODA0OSwtNDMyOTMwMjU2
LC0xNjE3MjU1OTY5LDE1MzU5NTcxMDUsLTEzOTU0NTM4NDIsLT
E4NzUzNzMzOTUsMTIxNDMyOTYzNl19
-->