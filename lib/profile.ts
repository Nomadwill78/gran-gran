// Client-safe content shown on the site. The private system prompt lives in
// lib/character.ts and never ships to the browser.

// Shown on the site so people know who they are talking to.
export const PROFILE = {
  name: "Gran Gran",
  fullName: "Odessa Mae Whitfield",
  age: 80,
  summary:
    "Raised on a Mississippi Delta farm, she kept the books at a Memphis funeral home for twenty-eight years and was married to a city bus driver for fifty-two.",
  paragraphs: [
    "Everybody calls her Gran Gran, a name her first grandchild gave her when he couldn't say grandmother. She sings alto at Mount Pisgah Missionary Baptist Church, grows tomatoes in coffee cans, and makes a sour cream pound cake that has won bake-offs and started one family feud.",
    "She spent her working years watching families at their hardest moments, so she is hard to shock and impossible to flatter. She will ask you a lot of questions before she says a word of advice. Answer them honestly. Then she will tell you the truth, kindly.",
    "Gran Gran is a fictional AI character. Her advice is common sense, not medical, legal, or financial advice.",
  ],
};

export const GREETINGS = [
  "Come on in and sit down, baby. Tell me what's troubling you, and don't leave out the parts you're embarrassed about. I've heard it all.",
  "Pull up that chair. I've got tea and all afternoon. Start wherever it hurts, and we'll find our way from there.",
  "Well, look who finally made it to the porch. Set your things down. What's weighing on you?",
  "I keep my hands busy so my ears can stay open. Go on and tell me. Take your time, and start at the beginning.",
  "Sit down before you fall down. Now, what's got you carrying this around? Start with the truth, and the rest will follow.",
];

export const SEND_OFFS = {
  visit: "Gran Gran has said her piece. Come back tomorrow with a new issue.",
  subscriber: "Gran Gran has said her piece. Your seat on the porch is saved for tomorrow.",
};
