---

title: What is a Dead Letter Queue?

---

Where invalid or unprocessable messages go to be analyzed by hand.

TODO:
- Poison messages

## History

The term "dead letter" comes from postal systems where [dead letter mail](https://en.wikipedia.org/wiki/Dead_letter_mail) is mail that both cannot be delivered to the addressee and cannot be returned to the sender. Undeliverable mail is invalid in some way: it doesn't follow postal regulations, has an incomplete address, or some other reason.

The U.S. Smithsonian National Postal Museum as more information about [dead letter offices](https://postalmuseum.si.edu/exhibition/about-postal-operations-administration/dead-letter-office).

## Message queues

Postal mail is often used as an analogy for [message queueing](https://en.wikipedia.org/wiki/Message_queue). A sender or producer places a message into queue, and then a receiver or consumer takes it and processes it. "Durable" message queues allow for a long time between production and consumption, typically increasing reliability.

When the message queue fails to deliver the message, or when the consumer repeatably fails to process it, some message queues offer the ability to automatically move the erroneous message to a dead letter queue (DLQ). Doing this keeps the message from being consumed again, preventing wasted consumer effort, decreasing the latency to process other messages.





DLQs should temporarily hold failing messages until they can be analyzed. Some messages maybIt may be necessary to make a code change to the consumer

There are two types of messages that might fail processing: messages that are invalid and will remain so forever, and messages that may one day be valid. DLQs work best when they only contain messages that may one day be valid.

Some example reasons why you might want to route a failing message to a DLQ are:

- The message payload exceeds the allowed limit. You may want to or need to raise the limit.
- The message payload cannot be deserialized. You may have an issue with your deserialization code.
- The message contains illegal values or requests an illegal operation. You may need
- The message has been retried its maximum number of times. There may have been a transient issue with a downstream system.

Messages in a DLQ need to be manually analyzed to determine the failure reason, if that reason needs to be addressed, 

There are other categories of messages that will always be invalid, and you wa

DLQs work best when they only contain legal messages that

Some reasons why it would be desirable to move a message might be moved to a DLQ are:

- The message payload exceeds the allowed limit.
- The message payload cannot be deserialized or has the wrong schema.
- The message contains stale data or a stale request.
- The message contains illegal values or requests an illegal operation.
- The message has been tampered with (using [HMAC](https://www.rfc-editor.org/info/rfc2104/) or similar for validation).
- The message has been retried its maximum number of times.

Some reasons 

Many of those failure reasons won't change over time: an invalid or out-of-order message will remain so forever. Other than exhausting retries because of a transient issue, the other failure reasons probably require a code change before the message can be processed.

## Poison messages

Using a DLQ
For message queues that preserve ordering, 

## Example: Amazon SQS

With a DLQ enabled, [Amazon SQS](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html) will move messages that reach the visibility timeout a configured number of times to the DLQ. SQS DLQs are the same as any other SQS queue, so you can inspect their messages in the web console, consume them programmatically, and they adhere to the DLQ's retention period.

```mermaid
sequenceDiagram
    autonumber
    participant Producer
    participant Queue@{type: "queue"}
    participant Consumer
    participant DLQ@{type: "queue"}

    Producer->>Queue: Produces message

    activate Queue
    Queue->>Queue: Made temporarily invisible
    Queue->>Consumer: Consumes message
    Consumer->>Consumer: Fails to process
    Queue->>Queue: Visibility timeout
    deactivate Queue

    activate Queue
    Queue->>Queue: Made temporarily invisible
    Queue->>Consumer: Consumes message
    Consumer->>Consumer: Fails to process
    Queue->>Queue: Visibility timeout

    Queue->>Queue: Max receive count reached
    Queue->>DLQ: Moved
    deactivate Queue
```

Note that there is only one consumer here. If you need multiple consumers to each have their own copy of messages, then you will need to use [Amazon SNS with multiple SQS queues](https://docs.aws.amazon.com/sns/latest/dg/sns-sqs-as-subscriber.html).

## Additional reading

- Enterprise Integration Patterns: [Dead Letter Channel](https://www.enterpriseintegrationpatterns.com/patterns/messaging/DeadLetterChannel.html)
- AWS: [What is a Dead-Letter Queue (DLQ)?](https://aws.amazon.com/what-is/dead-letter-queue/)
- Confluent: [What is Kafka Dead Letter Queue?](https://www.confluent.io/learn/kafka-dead-letter-queue/#why-use-a-kafka-dead-letter-queue)
- Microsoft Azure: [Overview of Service Bus dead-letter queues](https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-dead-letter-queues#the-dead-letter-queue)
<!--stackedit_data:
eyJoaXN0b3J5IjpbMTE4NjE1MDU4NSwtMTgxMzI3MTIyMSwxMT
EzMDg4NTUyLC05NjU4MDk0NzYsLTEzNjk5OTcwNzIsLTIxMzU2
NTE2OTQsNDc1Nzk3NDQ0LC0xOTgyMDcwODIwXX0=
-->