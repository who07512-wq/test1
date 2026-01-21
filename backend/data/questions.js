const questions = [
  {
    slug: "need-for-software-on-computer",
    question: "What is the need for software on a computer? Explain.",
    subject: "FIT",
    topic: "Software Basics",
    answer:
      "Software is required to make computer hardware useful. It allows users to perform tasks such as calculations, data processing, communication, and control of hardware devices.",
    related: [
      {
        slug: "types-of-software",
        question: "What are the types of software?"
      }
    ]
  },
  {
    slug: "types-of-software",
    question: "What are the types of software?",
    subject: "FIT",
    topic: "Software Basics",
    answer:
      "Software is mainly classified into system software and application software.",
    related: [
      {
        slug: "need-for-software-on-computer",
        question: "What is the need for software on a computer?"
      }
    ]
  }
];

module.exports = { questions };
