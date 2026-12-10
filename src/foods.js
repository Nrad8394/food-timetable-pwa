// Starter foods. Values from docs/food-data.md (Kenya Food Composition
// Tables 2018 and product labels). Rough, close enough to steer by.

export const WATER_ID = 'water';

const SML = (s, n, l) => [
  { name: 'Small', kcal: s },
  { name: 'Normal', kcal: n },
  { name: 'Large', kcal: l },
];
const one = (name, kcal) => [{ name, kcal }];
const ml = (pairs) => pairs.map(([name, kcal, vol]) => ({ name, kcal, ml: vol }));

// Category (see src/cats.js) and Lucide icon for each starter food. Drinks are all 'drink'.
const CAT = {
  ugali: 'starch', rice: 'starch', pilau: 'starch', chapati: 'starch', 'chapati-home': 'starch', bread: 'starch',
  mukimo: 'starch', matoke: 'starch', nduma: 'starch', 'sweet-potato': 'starch', chips: 'starch', githeri: 'starch',
  sukuma: 'veg', banana: 'veg', orange: 'veg', avocado: 'veg', mango: 'veg',
  egg: 'protein', beans: 'protein', 'chicken-stew': 'protein', 'beef-stew': 'protein', omena: 'protein',
  tilapia: 'protein', 'nyama-choma': 'protein', smokie: 'protein',
  mandazi: 'snack', samosa: 'snack',
};
const ICON = {
  water: 'droplet', ugali: 'wheat', rice: 'wheat', pilau: 'wheat', mukimo: 'wheat',
  chapati: 'croissant', 'chapati-home': 'croissant', mandazi: 'cookie', samosa: 'cookie', bread: 'sandwich',
  'lala-plain': 'milk', 'lala-sweet': 'milk', soda: 'cup-soda',
  'tea-black': 'coffee', 'tea-milk': 'coffee', 'tea-milk-sugar': 'coffee',
  egg: 'egg', sukuma: 'leafy-green', beans: 'bean', githeri: 'bean', chips: 'utensils', banana: 'banana', orange: 'citrus',
  matoke: 'carrot', nduma: 'carrot', 'sweet-potato': 'carrot', 'chicken-stew': 'drumstick', 'beef-stew': 'beef',
  'nyama-choma': 'beef', omena: 'fish', tilapia: 'fish', avocado: 'salad', mango: 'apple', uji: 'soup',
  smokie: 'ham', beer: 'beer', juice: 'glass-water',
};

const food = (id, name, sizes) => ({ id, name, kind: 'food', cat: CAT[id], icon: ICON[id], sizes, builtin: true });
const drink = (id, name, sizes, extra = {}) => ({ id, name, kind: 'drink', cat: 'drink', icon: ICON[id], sizes, builtin: true, ...extra });

export const STARTER_FOODS = [
  drink(WATER_ID, 'Water', ml([['Glass', 0, 250], ['Bottle', 0, 500]])),

  // Starter list
  food('ugali', 'Ugali', SML(295, 445, 665)),
  food('rice', 'Rice, plain', SML(180, 300, 415)),
  food('pilau', 'Pilau', SML(425, 640, 850)),
  food('chapati', 'Chapati', one('Each', 340)),
  food('chapati-home', 'Chapati (home, thin)', one('Each', 250)),
  food('mandazi', 'Mandazi', SML(165, 250, 370)),
  food('bread', 'Bread, white', one('Slice', 70)),
  drink('lala-plain', 'Maziwa lala, plain', ml([['250 ml', 165, 250], ['500 ml', 335, 500]])),
  drink('lala-sweet', 'Maziwa lala, sweetened', ml([['250 ml', 230, 250], ['500 ml', 465, 500]])),
  drink('soda', 'Soda', ml([['300 ml', 130, 300], ['500 ml', 215, 500]])),
  drink('tea-black', 'Tea, black, no sugar', ml([['Mug', 5, 250]])),
  drink('tea-milk', 'Tea with milk, no sugar', ml([['Mug', 55, 250]])),
  drink('tea-milk-sugar', 'Tea with milk + 1 tsp sugar', ml([['Mug', 70, 250]])),
  food('egg', 'Boiled egg', one('Each', 65)),
  food('sukuma', 'Sukuma wiki', SML(55, 80, 135)),
  food('beans', 'Beans / ndengu stew', SML(165, 275, 385)),
  food('githeri', 'Githeri', SML(390, 550, 785)),
  food('chips', 'Chips', SML(360, 600, 840)),
  food('samosa', 'Samosa (meat)', one('Each', 290)),
  food('banana', 'Banana', one('Each', 105)),
  food('orange', 'Orange', one('Each', 65)),

  // Additions
  food('matoke', 'Matoke (with meat)', SML(295, 415, 530)),
  food('nduma', 'Nduma (arrowroot)', SML(110, 220, 325)),
  food('sweet-potato', 'Sweet potato, boiled', SML(150, 255, 355)),
  food('chicken-stew', 'Chicken stew', SML(255, 380, 630)),
  food('beef-stew', 'Beef stew', SML(265, 395, 640)),
  food('omena', 'Omena (stewed)', SML(180, 270, 450)),
  food('tilapia', 'Tilapia, fried', SML(230, 380, 570)),
  food('avocado', 'Avocado', SML(95, 185, 370)),
  food('mango', 'Mango', SML(95, 160, 225)),
  drink('uji', 'Uji', ml([['Small, no sugar', 160, 300], ['Normal, 2 tsp sugar', 195, 300], ['Large, 3 tsp sugar', 320, 500]])),
  food('mukimo', 'Mukimo', SML(235, 355, 530)),
  food('nyama-choma', 'Nyama choma (goat)', SML(195, 390, 590)),
  food('smokie', 'Smokie / sausage', one('Each', 135)),
  drink('beer', 'Beer (lager)', ml([['500 ml', 210, 500]]), { alcohol: true }),
  drink('juice', 'Juice', ml([['300 ml', 150, 300], ['500 ml', 250, 500]])),
];
