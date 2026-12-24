(function (global) {
  'use strict';

  const questions = [
    {
      id: 'redirect',
      prompt: 'You see https://example.com/login?next=https://evil.example/ . What should you check first?',
      options: [
        'Log in, because the site looks normal',
        'Check where the next parameter points — it is off-site',
        'Ignore it, because the URL uses HTTPS',
      ],
      answer: 1,
      explanation: 'The next= parameter points to evil.example, not example.com. A redirect can send you to a fake site after you think you are logging in somewhere trusted.',
    },
    {
      id: 'credentials',
      prompt: 'What is suspicious about https://user:password@bank.example/ ?',
      options: [
        'Nothing; it is just a long URL',
        'A username and password are embedded in the link',
        'HTTPS makes it safe',
      ],
      answer: 1,
      explanation: 'Credentials in the URL appear before the @ symbol. Never share or click such links; they may try to harvest what you type or expose the account.',
    },
    {
      id: 'http',
      prompt: 'What is the main concern with http://example.com/ ?',
      options: [
        'It will never open',
        'Traffic is not encrypted',
        'It is definitely malware',
      ],
      answer: 1,
      explanation: 'HTTP sends data unencrypted between your browser and the server. It can be read or altered on the network, even though it is not automatically malware.',
    },
    {
      id: 'punycode',
      prompt: 'A domain looks like xn--pypal-4ve.com. What does that suggest?',
      options: [
        'It is faster',
        'It is Punycode and can disguise characters',
        'It is owned by a large brand',
      ],
      answer: 1,
      explanation: 'Punycode encodes non-ASCII characters in a domain. It can be legitimate, but it is also used to make lookalike domains confusing to read.',
    },
    {
      id: 'homoglyph',
      prompt: 'Which host is the strongest warning for a mixed-script/homoglyph attack?',
      options: [
        'example.com',
        'аpple.com with a Cyrillic а',
        'google.co.uk',
      ],
      answer: 1,
      explanation: 'Mixing Latin letters with Cyrillic or Greek letters can imitate a real brand. The lookalike character may be nearly impossible to spot by eye.',
    },
    {
      id: 'null-byte',
      prompt: 'What might https://example.com/%00 hint at?',
      options: [
        'A zero byte or malformed path',
        'A faster page',
        'A valid certificate',
      ],
      answer: 0,
      explanation: 'Percent-encoded null bytes can be used to break parsers or hide a path. Encoded traversal sequences are another common trick.',
    },
    {
      id: 'port',
      prompt: 'Why might https://example.com:8080/ be a warning?',
      options: [
        'Port 8080 is invalid',
        'Non-standard ports are uncommon in ordinary links',
        'It always means malware',
      ],
      answer: 1,
      explanation: 'Port 8080 can be perfectly valid, but ordinary web links usually use 80 or 443. An unusual port is a prompt to look closer, not proof of anything.',
    },
    {
      id: 'ip-host',
      prompt: 'Which of these is an IP-address host?',
      options: [
        'example.com',
        '192.0.2.10',
        'google.co.uk',
      ],
      answer: 1,
      explanation: '192.0.2.10 is an IPv4 address. IP hosts can be legitimate for testing, but they are uncommon for everyday sites and can hide the real destination.',
    },
    {
      id: 'encoding',
      prompt: 'Why can a long, heavily encoded URL be suspicious?',
      options: [
        'It is always illegal',
        'Encoding can hide the real destination or path',
        'It always loads faster',
      ],
      answer: 1,
      explanation: 'Percent-encoding is normal in URLs, but very long or dense encodings can be used to obscure what is actually being requested.',
    },
    {
      id: 'https-misconception',
      prompt: 'A site uses HTTPS. What does that tell you?',
      options: [
        'It is definitely safe',
        'The connection is encrypted, but the site could still be malicious',
        'The domain has been registered for years',
      ],
      answer: 1,
      explanation: 'HTTPS protects the connection, not the trustworthiness of the site. A phishing site can use a valid certificate too.',
    },
    {
      id: 'batch',
      prompt: 'You paste several links and one shows an embedded username and password. What should you do?',
      options: [
        'Click it to see what happens',
        'Treat it as a red flag and avoid it',
        'Add it to your bookmarks',
      ],
      answer: 1,
      explanation: 'Credentials in a URL are a red flag. Avoid the link, and if you already clicked it, change the relevant password and enable two-factor authentication.',
    },
  ];

  const api = { questions };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.UrlLensQuiz = api;
})(typeof window !== 'undefined' ? window : globalThis);
