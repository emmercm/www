---

title: What is a Dead Letter Queue?

---

Where invalid or unprocessable messages go to be analyzed by hand.

## History

The term "dead letter" comes from postal systems where [dead letter mail](https://en.wikipedia.org/wiki/Dead_letter_mail) is mail that both cannot be delivered to the addressee and cannot be returned to the sender. Undeliverable mail is invalid in some way: it doesn't follow postal regulations, has an incomplete address, or some other reason.

The U.S. Smithsonian National Postal Museum as more information about [dead letter offices](https://postalmuseum.si.edu/exhibition/about-postal-operations-administration/dead-letter-office).

## Message queues

Postal mail is often used as an analogy for [message queueing](https://en.wikipedia.org/wiki/Message_queue) in computer science. A sender or producer places a message into a queue, and then a receiver or consumer takes it and processes it.

When a message queueing service fails to deliver a message, or when a consumer repeatably fails to process it, messages can (and should) be moved to a "dead letter queue" (DLQ). Some message queueing services can manage this automatically based on a policy, while others require the consumer to implement the functionality.

Moving a failing message to the DLQ is important for a few reasons:

- It prevents the message from being consumed, reducing wasted consumer effort and decreasing the latency to process other messages.
- It alerts a human to a systemic problem that needs manual intervention.

DLQs temporarily hold failing messages until they can be manually analyzed. Some messages may be entirely invalid and can be discarded or purged, but others may require a consumer code change before the messages can be "redriven" back to the main queue. It generally does _not_ make sense to programmatically consume from a DLQ, i.e. treating it like a retry queue. Unlike retry queues, DLQs are for unprocessable messages that require manual intervention.

Some example reasons why you might want to route a failing message to a DLQ are:

- The message payload exceeds the allowed limit. You may want to or need to raise the limit.
- The message adheres to the correct schema but still cannot be deserialized. You may have an issue with your deserialization code.
- The message exceeds its TTL. You may need to manually determine if it is safe to redrive the message.
- The message has been retried its maximum number of times. There may have been a transient issue with a downstream system.

Because messages in a DLQ require manual analysis, it is best to keep messages that are invalid (and will remain so forever) out of the DLQ. Some example scenarios:

- The message does not adhere to the correct schema or serialization format.
- The message contains stale data or a stale request.
- The message contains invalid values or requests an invalid operation.
- The message has been tampered with (using [HMAC](https://www.rfc-editor.org/info/rfc2104/) or similar for validation).

## Monitoring

You should create automated alerts to alert an on-call engineer to DLQ queue depth and/or old message age. Not every DLQ will warrant paging an engineer overnight, but a timely response is needed before DLQed messages are expired by any configured retention period.

<!-- TODO: link sleep-driven development -->

If you have a latency [SLO or SLA](/blog/slis-slos-and-slas-what-are-they) guarantee to process messages in a timely manner, routing messages to a DLQ may cause you to break it because of the time required for a human to analyze them.

<!-- TODO: link why not retry forever -->

## Poison messages

For message queues that preserve ordering, an unprocessable message at the head of the queue may block all other messages from being processed. These are called a "[poison message](https://en.wikipedia.org/wiki/Poison_message)" or "poison pill."

For entirely invalid messages, you will want to discard them so they don't block everything else. For other, possibly-valid messages, you can only use a DLQ if you're willing to let those messages process out of order.

## Example: Amazon SQS

With a DLQ enabled, [Amazon SQS](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html) will move messages that reach the visibility timeout a configured number of times to the DLQ. SQS DLQs are the same as any other SQS queue, so you can inspect their messages in the web console, consume them programmatically (though you shouldn't), and they adhere to the DLQ's retention period.

Here is an example where a message is retried only once before being DLQed:

```mermaid
sequenceDiagram
    autonumber
    participant Producer
    participant Queue@{type: "queue"}
    participant Consumer
    participant DLQ@{type: "queue"}

    Producer->>Queue: SendMessage

    Consumer->>+Queue: ReceiveMessage
    Queue->>Queue: Made temporarily invisible
    Queue-->>Consumer: Message delivered
    Consumer->>Consumer: Fails to process
    Queue->>Queue: Visibility timeout
    deactivate Queue

    Consumer->>+Queue: ReceiveMessage
    Queue->>Queue: Made temporarily invisible
    Queue-->>Consumer: Message delivered
    Consumer->>Consumer: Fails to process
    Queue->>Queue: Visibility timeout

    Queue->>Queue: Max receive count reached
    Queue->>DLQ: Moved
    deactivate Queue
```

Note that there is only one consumer here. If you need multiple consumers to each have their own copy of messages, then you will need to use [Amazon SNS with multiple SQS queues](https://docs.aws.amazon.com/sns/latest/dg/sns-sqs-as-subscriber.html).

## Example: AMQP

Starting with [AMQP 0-9-1](https://www.rabbitmq.com/tutorials/amqp-concepts#queue-durability) (November 2008), messages can be configured as persistent or durable (the language changed in AMQP 1.0), requiring messages to be persisted to disk for later consumption. [RabbitMQ](https://www.rabbitmq.com/), [Apache ActiveMQ](https://activemq.apache.org/), and [Apache Artemis](https://artemis.apache.org/) are popular technologies that support AMQP.

AMQP 1.0 does not define a standard for DLQs, so different brokers require different solutions:

- RabbitMQ's [dead letter exchanges](https://www.rabbitmq.com/docs/dlx) can route rejected, TTL-expired, and max-`delivery-limit`-reached (with quorum queues) messages to a DLQ.
- Apache ActiveMQ's [dead letter handling](https://activemq.apache.org/components/classic/documentation/message-redelivery-and-dlq-handling) can route rejected and TTL-expired messages to a DLQ. ActiveMQ tracks the message delivery count, and retry limits are enforced by the [broker redelivery plugin](https://activemq.apache.org/components/classic/documentation/message-redelivery-and-dlq-handling#broker-redelivery-v57) or manually by the consumer.
- Apache Artemis' [dead letter handling](https://artemis.apache.org/components/artemis/documentation/latest/undelivered-messages.html#dead-letter-addresses) can route `max-delivery-attempts`-reached messages to a dead letter address. TTL-expired messages are handled by an [expiry address](https://artemis.apache.org/components/artemis/documentation/latest/message-expiry.html#configuring-expiry-addresses).

## Example: Apache Kafka (by hand)

[Apache Kafka](https://kafka.apache.org/) does not have a native concept of a DLQ. Instead, consumers have to implement DLQ logic themselves, routing to retry or DLQ topics when appropriate.

Kafka does not track the attempt or retry count of each message, retries are instead typically handled by the consumer not acknowledging the failed message. If you want to DLQ messages after a certain number of failed attempts, you will need to implement retry count tracking yourself in each consumer. Count tracking can be accomplished by wrapping the original payload in an "envelope" object that tracks the count, or by setting a header on a new Kafka record. Both strategies require the message to be newly published with its new data to a topic, so retry count tracking will break strict ordering guarantees.

Here is an example where a message is retried only once before being DLQed, maintaining strict ordering:

```mermaid
sequenceDiagram
    autonumber
    participant Producer
    participant Topic@{type: "queue"}
    participant Consumer
    participant DLQ@{type: "queue"} as DLQ Topic

    Producer->>Topic: Publish record

    Consumer->>+Topic: Polls for records
    Topic-->>Consumer: Consumes record
    Consumer->>Consumer: Fails to process
    Consumer->>Consumer: Fails to process
    Consumer->>DLQ: Publish message
    Consumer->>Topic: Commit offset
    deactivate Topic
```

If you don't have to maintain strict ordering of messages, then you can use a retry queue, where the published records hold the current retry count.

```mermaid
sequenceDiagram
    autonumber
    participant Producer
    participant Topic@{type: "queue"}
    participant Consumer
    participant Retry@{type: "queue"} as Retry Topic
    participant DLQ@{type: "queue"} as DLQ Topic

    Producer->>Topic: Publish record

    par Consume from the primary topic
        Consumer->>+Topic: Polls for records
        Topic-->>Consumer: Consumes record
        Consumer->>Consumer: Fails to process
        Consumer->>Retry: Publish message<br>(with retry count)
        Consumer->>Topic: Commit offset
        Deactivate Topic
    end

    par Consume from the retry topic
        Consumer->>+Retry: Polls for records
        Retry-->>Consumer: Consumes record
        Consumer->>Consumer: Fails to process
        Consumer->>DLQ: Publish message
        Consumer->>Retry: Commit offset
        deactivate Retry
    end
```

Other event streaming systems such as [Apache Pulsar](https://pulsar.apache.org/) can also use this methodology.

## Summary

- DLQs temporarily hold messages that failed to be processed, likely multiple times.
- DLQs help unblock or reduce wasted effort on the primary queue.
- Messages in the DLQ have to be manually analyzed.
- DLQs should be monitored for queue depth and/or oldest message age, alerting an on-call engineer.
- DLQs should never contain entirely invalid messages; those should be discarded instead.
- Messages in a DLQ might need to be manually "redriven" to the primary queue after a code change, if safe.

## Additional reading

- Enterprise Integration Patterns: [Dead Letter Channel](https://www.enterpriseintegrationpatterns.com/patterns/messaging/DeadLetterChannel.html)
- AWS: [What is a Dead-Letter Queue (DLQ)?](https://aws.amazon.com/what-is/dead-letter-queue/)
- Confluent: [What is Kafka Dead Letter Queue?](https://www.confluent.io/learn/kafka-dead-letter-queue/#why-use-a-kafka-dead-letter-queue)
- Microsoft Azure: [Overview of Service Bus dead-letter queues](https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-dead-letter-queues#the-dead-letter-queue)
<!--stackedit_data:
eyJoaXN0b3J5IjpbLTE5MzE4NDIyOCwxNTc1NTA5NTY3LDYzMz
g2NDI0MiwtNjgzNjUxMjA1LDIwMDE4NTIwOCw1MDkyMTYyOTQs
LTE3MDQ1NjYyNzksMTQ4MjUxMTU4NSwxNjUxMTc0MTc0LC0xND
UxMTQxODAwLDE2Mjc3NTAyNDEsNTczODgwODY1LDM3MzA4ODE0
MCwtMTE0ODYxNzM1MywxMjM3NjYxMjAyLC0xNTQwMDA5NjU2LC
04MTkwNzQyNDMsOTI4NTI3ODg1LDQxMTg4OTQ0LC0zMDEwOTUx
MDBdfQ==
-->