export const gift = {
  title: 'THE CHRISTMAS DIVE',
  revealTitle: 'We are going to the oyster farm tour on the Hawkesbury River!!!',
  message: 'It includes a nice scenic cruise of the river and a guided tour of the oyster farm, 12 (!!!) fresh oysters per person, BYO alcohol (it says its welcomed) and a lovely day out with memu!!!',
  signoff: 'MERRY CHRISTMAS!!',
  secondsPerQuestion: 25,
  metresPerQuestion: 1000,
};

export type Tier = 'plankton' | 'tooclever' | 'schooler' | 'rare' | 'deepcut' | 'krillion';
export type Answer = { text: string; aliases?: string[] };
export type Question = {
  id: string;
  prompt: string;
  answer: Answer;
  clue: { title: string; text: string };
};

// Personal trivia questions and custom clue text.
// Each correct answer advances the same distance. There are no rarity scores.
export const questions: Question[] = [
  {
    id: 'our-squirrels',
    prompt: 'What are the names of the squirrels that totally don’t represent us?',
    answer: {
      text: 'Chippy and Chippette',
      aliases: ['Chippette and Chippy', 'Chippy Chippette', 'Chippette Chippy'],
    },
    clue: {
      title: 'Just the two of us',
      text: 'We are soooooooo these squirrels and they love doing things together....',
    },
  },
  {
    id: 'luna-sunrises',
    prompt: 'How many sunrises next to a body of water have we woken up to in Luna?',
    answer: { text: '3', aliases: ['Three'] },
    clue: {
      title: 'Follow the tide',
      text: 'Bodies of water supply some awesome things....',
    },
  },
  {
    id: 'our-travels',
    prompt: 'How many countries have we travelled together?',
    answer: { text: '2', aliases: ['Two'] },
    clue: {
      title: 'Another adventure together',
      text: 'Overseas was the first time I tried something really yummy....',
    },
  },
  {
    id: 'happy-hour',
    prompt: 'The best happy hour snack is....?',
    answer: { text: 'Oysters', aliases: ['Oyster'] },
    clue: {
      title: 'Bring an appetite',
      text: 'Oysters mmmmmmmmm....',
    },
  },
  {
    id: 'lisbon-meal',
    prompt: 'What was the name of the place we jumped out of the Uber in Lisbon to have a delicious meal at?',
    answer: { text: 'Oysters and Margaritas' },
    clue: {
      title: 'Worth jumping out for',
      text: 'Forever searching for a spicy margarita that was as good as that one.....',
    },
  },
  {
    id: 'lemon-and-vinaigrette',
    prompt: 'What’s a really delicious seafood meal that you love that involves lemon and vinaigrette?',
    answer: { text: 'Oysters', aliases: ['Oyster'] },
    clue: {
      title: 'A little something to open',
      text: 'Woowwwww oysterssssssssssssssssssss',
    },
  },
  {
    id: 'oyster-experience',
    prompt: 'Would it be awesome to have an oyster tasting experience? (Yes/No)',
    answer: { text: 'Yes' },
    clue: {
      title: 'The secret is within reach',
      text: 'OMG OYSTERSSSSSSSSSSS!!!!!!!!!!',
    },
  },
  {
    id: 'merry-christmas',
    prompt: 'Merry Christmas memu!!!!!! (Answer is merry christmas)',
    answer: { text: 'Merry Christmas' },
    clue: {
      title: 'Merry Christmas, memu!',
      text: 'OYSYSETROYSRETSEORSOEYROSTYEERTOSERYOSERTSYSYRYOSERSETYSERYTSORESTYYOOYOYSETROYSETRESEROYSTERSO!!!',
    },
  },
];
