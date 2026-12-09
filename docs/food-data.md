# Food data: Kenyan portions

Values for the calorie-tracking app. Each food has small, normal and large portions in grams or ml, with kcal and macros for each portion.

## Sources and method

- **KFCT**: Kenya Food Composition Tables 2018 (FAO and Government of Kenya). Main source. Values are per 100 g of food as cooked and eaten, and most Kenyan dishes are entered as cooked mixed dishes, such as 15019 White Chapati and 15053 Githeri. Food codes are listed in the tables below. PDF copy: https://s3-eu-west-1.amazonaws.com/s3.sourceafrica.net/documents/118973/FAO-Kenya-Food-Composition-Tables-2018.pdf
- **Coca-Cola Kenya**: product page for Coca-Cola Original (180 kJ, about 43 kcal, and 10.6–11 g carbs per 100 ml).
- **USDA FoodData Central**: used for beer, stewed chicken and fries, which KFCT does not cover.
- **UK McCance & Widdowson**: used for thick-cut chip-shop chips, which are closer to Kenyan chips than US fries are. This source was not on the preferred list.
- I could not find Brookside or KCC labels online, so the lala values use KFCT "Lala – Industrial" (06020). The sweetened lala values are an estimate.

**How portions were chosen.** The weights are estimates of typical Nairobi kibanda and home servings. KFCT gives nutrients per 100 g but no serving sizes. "Normal" is what a kibanda serves one adult. "Small" is a side portion or light eater's serving. "Large" is a big appetite or a double serving. Portion weights are the least certain part of this file, and they matter more than the per-100 g values. Weigh a few of your real meals once to check them.

**Rounding.** kcal is rounded to 5. Macros are rounded to 1 g. P = protein, C = available carbs, F = fat, Fib = fibre.

**Confidence.** High means a sourced value with a predictable portion. Medium means a sourced value with a portion that varies, or a close proxy food. Low means an estimate.

## Starter list

| Food | Size | Portion | kcal | P | C | F | Fib | Fullness / variability | Source (confidence) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ugali | S | 200 g, palm-sized slab | 295 | 7 | 55 | 4 | 8 | Low protein. Fills you up per kcal because it is mostly water and starch. | KFCT 15009 refined maize ugali, 148 kcal/100 g (medium) |
| | N | 300 g, standard kibanda piece | 445 | 10 | 82 | 6 | 12 | | |
| | L | 450 g, big plate or double | 665 | 15 | 123 | 9 | 18 | KFCT fibre of 4 g/100 g looks high for sifted flour. Real fibre may be about half. | |
| Rice, plain | S | 150 g, about 1 cup | 180 | 4 | 39 | 0 | 0 | Low protein, low fibre. Not very filling. | KFCT 01059 boiled white rice, 119 kcal/100 g (medium) |
| | N | 250 g, kibanda plate | 300 | 7 | 66 | 1 | 1 | Add about 40 kcal per tsp of oil if cooked with oil. | |
| | L | 350 g, heaped plate | 415 | 9 | 92 | 1 | 1 | | |
| Pilau (with meat) | S | 200 g, side scoop | 425 | 14 | 50 | 19 | 2 | Medium protein from the meat. High fat from the oil. | KFCT 15036, 213 kcal/100 g (medium) |
| | N | 300 g, kibanda plate | 640 | 21 | 74 | 28 | 3 | Oil varies a lot by cook. | |
| | L | 400 g, wedding or heaped plate | 850 | 28 | 99 | 38 | 4 | | |
| Chapati | each | 80 g, kibanda chapati | 340 | 6 | 40 | 17 | 2 | Low protein. About half the kcal comes from oil. | KFCT 15019 white chapati, 424 kcal/100 g (medium) |
| | | | | | | | | A thin home chapati with little oil is about 60 g and 250 kcal. | |
| Mandazi | S | 40 g, small kiosk triangle | 165 | 2 | 19 | 9 | 1 | Low protein, high fat. Not filling. | KFCT 15004 mahamri as proxy, 413 kcal/100 g (medium; weights low) |
| | N | 60 g, normal triangle | 250 | 4 | 28 | 13 | 1 | | |
| | L | 90 g, big bakery mandazi | 370 | 5 | 42 | 20 | 2 | | |
| Bread, white | slice | 28 g, from a 400 g loaf | 70 | 2 | 14 | 1 | 1 | Low fibre. Not filling. | KFCT 01007, 249 kcal/100 g (high) |
| | | | | | | | | Add about 35 kcal per tsp of Blue Band. | |
| Maziwa lala, plain | 250 ml | small packet or glass | 165 | 7 | 11 | 11 | 0 | Good protein for a drink. Fairly filling. | KFCT 06020 lala, industrial, 65 kcal/100 g (high) |
| | 500 ml | 500 ml packet | 335 | 14 | 21 | 21 | 0 | | |
| Maziwa lala, sweetened or flavoured | 250 ml | small packet | 230 | 7 | 28 | 11 | 0 | Added sugar adds about 70 kcal per 250 ml. | Estimate: plain lala plus about 7 g sugar/100 ml (low) |
| | 500 ml | 500 ml packet | 465 | 14 | 56 | 21 | 0 | Check the pack label to confirm. | |
| Soda (Coca-Cola) | 300 ml | glass bottle | 130 | 0 | 32 | 0 | 0 | All sugar, not filling. Fanta and Sprite are similar. Zero/No Sugar is 0 kcal. | Coca-Cola Kenya site, 43 kcal/100 ml (high) |
| | 500 ml | PET bottle | 215 | 0 | 53 | 0 | 0 | | |
| Tea, black, no sugar | mug | 250 ml | 5 | 0 | 1 | 0 | 0 | Essentially free. | General (high) |
| Tea with milk, no sugar | mug | 250 ml, about 1/3 milk | 55 | 3 | 5 | 3 | 0 | | KFCT 06022 whole milk (medium) |
| Tea with milk + 1 tsp sugar | mug | 250 ml, about 1/3 milk | 70 | 3 | 9 | 3 | 0 | Half-milk chai is about 105 kcal. Each extra tsp of sugar adds 16 kcal. | KFCT 06022 + 11003 sugar (medium) |
| Boiled egg | each | about 50 g edible, medium egg | 65 | 6 | 1 | 4 | 0 | High protein for its kcal. Filling. | KFCT 07027, 134 kcal/100 g (high) |
| | | | | | | | | A large egg is about 80 kcal. A fried egg (KFCT 15022) is about 110 kcal. | |
| Sukuma wiki (fried) | S | 100 g, side scoop | 55 | 3 | 2 | 3 | 4 | High fibre, very low kcal. Fills you up. | KFCT 15031 stir-fried kale, 54 kcal/100 g (medium) |
| | N | 150 g, kibanda side | 80 | 4 | 3 | 5 | 6 | KFCT assumes little oil. Each extra tbsp of oil adds about 120 kcal. | |
| | L | 250 g, big portion | 135 | 6 | 5 | 8 | 10 | | |
| Beans / ndengu stew | S | 150 g, one ladle | 165 | 10 | 16 | 5 | 7 | Good protein and high fibre. Very filling. | KFCT 15045 bean stew 108 kcal/100 g and 15043 ndengu stew 109 kcal/100 g (medium) |
| | N | 250 g, bowl or plate side | 275 | 17 | 27 | 9 | 11 | Coconut (wet fry) versions are higher. | |
| | L | 350 g, big bowl | 385 | 24 | 37 | 12 | 16 | | |
| Githeri | S | 250 g, small plate | 390 | 17 | 49 | 11 | 18 | High fibre, decent protein. Very filling. | KFCT 15053 stewed githeri, 157 kcal/100 g (medium) |
| | N | 350 g, kibanda plate | 550 | 23 | 69 | 15 | 25 | Plain boiled githeri with no oil is lower. Fried githeri is higher. | |
| | L | 500 g, heaped plate | 785 | 34 | 99 | 21 | 36 | | |
| Chips | S | 150 g, "chips nusu" or side | 360 | 5 | 46 | 18 | 3 | Low protein, high fat. Not filling for the kcal. | Estimate: thick-cut chip-shop chips, about 240 kcal/100 g (McCance & Widdowson). USDA thin fries are about 310 (low) |
| | N | 250 g, standard plate | 600 | 8 | 76 | 31 | 6 | Oil absorption varies a lot. Thin, crisp chips are higher. | |
| | L | 350 g, large or shared plate | 840 | 11 | 107 | 43 | 8 | | |
| Samosa (meat) | each | 65 g, street samosa | 290 | 12 | 26 | 14 | 2 | Some protein, high fat. | KFCT 15025, 443 kcal/100 g (medium) |
| | | | | | | | | Big samosas are about 90 g and 400 kcal. A vegetable samosa (15026) of 65 g is about 210 kcal. | |
| Banana | each | about 110 g edible, medium | 105 | 1 | 23 | 0 | 3 | Moderately filling. A small ndizi kisukari is about 60 kcal. | KFCT 05004, 95 kcal/100 g (high) |
| Orange | each | about 150 g edible, medium | 65 | 1 | 11 | 0 | 5 | High fibre, low kcal. Fills you up. | KFCT 05023, 42 kcal/100 g (high) |

## Additions

| Food | Size | Portion | kcal | P | C | F | Fib | Fullness / variability | Source (confidence) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Matoke (stewed with meat) | S | 250 g, small plate | 295 | 15 | 33 | 10 | 5 | Moderate protein. Fairly filling. | KFCT 15056, 118 kcal/100 g (medium) |
| | N | 350 g, kibanda plate | 415 | 21 | 47 | 14 | 6 | Without meat, protein drops to about 5 g. | |
| | L | 450 g, heaped plate | 530 | 27 | 60 | 18 | 8 | | |
| Nduma (arrowroot), boiled | S | 100 g, 1–2 small pieces | 110 | 3 | 22 | 0 | 2 | Dense starch, moderately filling. | KFCT 02020, 109 kcal/100 g (high) |
| | N | 200 g, 1 medium tuber | 220 | 6 | 45 | 1 | 4 | | |
| | L | 300 g, large tuber | 325 | 10 | 67 | 1 | 6 | | |
| Sweet potato, boiled | S | 150 g, 1 small | 150 | 3 | 31 | 1 | 6 | High fibre. Filling. | KFCT 02027, 101 kcal/100 g (high) |
| | N | 250 g, 1 medium | 255 | 4 | 52 | 1 | 10 | | |
| | L | 350 g, 1 large | 355 | 6 | 73 | 1 | 14 | | |
| Chicken stew | S | 1 small piece, about 100 g meat + sauce | 255 | 25 | 3 | 16 | 1 | High protein. Filling. | Estimate: USDA stewed chicken with skin, 219 kcal/100 g, plus sauce oil (low) |
| | N | quarter chicken, about 150 g meat + sauce | 380 | 37 | 5 | 24 | 1 | Skinless or kienyeji chicken is leaner. Fried chicken is higher. | |
| | L | half chicken, about 250 g meat + sauce | 630 | 61 | 8 | 40 | 2 | | |
| Beef stew | S | about 100 g meat + sauce | 265 | 31 | 3 | 14 | 1 | High protein. Filling. | KFCT 07040 stewed medium-fat beef, 224 kcal/100 g, plus estimated sauce (medium) |
| | N | about 150 g meat + sauce, kibanda bowl | 395 | 46 | 5 | 23 | 1 | Fatty cuts and a lot of oil can add 100+ kcal. | |
| | L | about 250 g meat + sauce | 640 | 77 | 8 | 36 | 2 | | |
| Omena (stewed) | S | 100 g, side portion | 180 | 9 | 6 | 13 | 1 | Good protein and calcium. | KFCT 15017 omena stew, 180 kcal/100 g (medium) |
| | N | 150 g, kibanda portion | 270 | 13 | 9 | 20 | 1 | Oil varies a lot. | |
| | L | 250 g, big portion | 450 | 22 | 15 | 33 | 2 | | |
| Tilapia, fried (whole fish) | S | small fish, about 120 g edible flesh | 230 | 30 | 0 | 12 | 0 | Very high protein. Filling. | Estimate from KFCT 08010 raw tilapia plus frying oil and water loss (low) |
| | N | medium fish, about 200 g edible flesh | 380 | 50 | 0 | 19 | 0 | Wet-fry adds about 50–100 kcal of sauce. | |
| | L | large fish, about 300 g edible flesh | 570 | 75 | 0 | 29 | 0 | | |
| Avocado | S | about 50 g, ¼ large or ½ small | 95 | 1 | 1 | 10 | 2 | Mostly fat. Moderately filling. | KFCT 05003, 185 kcal/100 g (high) |
| | N | about 100 g, ½ large | 185 | 2 | 1 | 20 | 4 | Hass is smaller than Fuerte. | |
| | L | about 200 g, 1 whole large | 370 | 3 | 2 | 39 | 8 | | |
| Mango | S | about 150 g edible, small (ngowe) | 95 | 1 | 21 | 0 | 2 | Sweet. Moderately filling. | KFCT 05019, 64 kcal/100 g (high) |
| | N | about 250 g edible, medium apple mango | 160 | 2 | 35 | 1 | 4 | | |
| | L | about 350 g edible, large | 225 | 2 | 49 | 1 | 6 | | |
| Uji (maize or mixed flour) | S | 300 ml mug, no sugar | 160 | 5 | 26 | 3 | 3 | Low protein. Mostly water, so it fills you up only briefly. | KFCT 15001, 52 kcal/100 g (medium) |
| | N | 300 ml mug + 2 tsp sugar | 195 | 5 | 34 | 3 | 3 | Wimbi (millet) uji is thinner, about 40 kcal/100 g. Uji made with milk adds about 70 kcal per 100 ml of milk. | KFCT 15001 + 11003 sugar |
| | L | 500 ml + 3 tsp sugar | 320 | 8 | 54 | 6 | 6 | | |
| Mukimo | S | 200 g, side scoop | 235 | 10 | 41 | 1 | 10 | High fibre. Filling. | KFCT 15054, 118 kcal/100 g (medium) |
| | N | 300 g, plate | 355 | 15 | 62 | 2 | 14 | KFCT has almost no fat. Each tbsp of butter or oil adds about 100–120 kcal. | |
| | L | 450 g, heaped plate | 530 | 23 | 92 | 3 | 22 | | |
| Nyama choma (goat) | S | about 100 g cooked meat, ¼ kg ordered with bone | 195 | 28 | 0 | 9 | 0 | Very high protein. Filling. | KFCT 07046 medium-fat goat, 196 kcal/100 g (medium) |
| | N | about 200 g cooked meat, ½ kg ordered | 390 | 56 | 0 | 19 | 0 | Fatty beef choma or mbuzi ribs can be 50% higher. Count only your share. | |
| | L | about 300 g cooked meat, ¾ kg ordered | 590 | 83 | 0 | 28 | 0 | | |
| Smokie / sausage | each | about 50 g | 135 | 5 | 1 | 13 | 0 | Mostly fat. Not filling. | KFCT 07056 frankfurter, 272 kcal/100 g (medium) |
| | | | | | | | | A beef sausage is about 115 kcal. Deep-fried adds about 20 kcal. | |
| Beer (lager, e.g. Tusker) | 500 ml | 1 bottle | 210 | 2 | 18 | 0 | 0 | Not filling. kcal come from alcohol and carbs. | USDA regular beer, about 43 kcal/100 ml (medium) |
| Juice (fresh or packed) | 300 ml | glass | 150 | 1 | 37 | 0 | 0 | Little fibre. Not filling. | Estimate, about 50 kcal/100 ml (low) |
| | 500 ml | bottle | 250 | 2 | 62 | 0 | 0 | Sugar varies a lot by brand. Check the label. | |

Kachumbari is not in the list. It is about 25 kcal per 100 g side, so you can log it as roughly zero.

## Changes from the original guesses

| Food | Guess | New | Reason |
| --- | --- | --- | --- |
| Ugali | 250 / 400 / 550 | 295 / 445 / 665 | KFCT gives 148 kcal/100 g. Portions were set at 200 / 300 / 450 g, and the old numbers implied pieces that are too small for a kibanda serving. |
| Rice, plain | 230 / 360 / 480 | 180 / 300 / 415 | KFCT boiled rice is only 119 kcal/100 g. The old guesses assumed oil or larger plates. |
| Pilau | 350 / 500 / 650 | 425 / 640 / 850 | KFCT pilau is 213 kcal/100 g because of the oil and meat. |
| Chapati | 250 | 340 | KFCT chapati has 21% fat. A thin home chapati is still about 250. |
| Mandazi | 150 / 200 / 250 | 165 / 250 / 370 | The fried-dough proxy is about 410 kcal/100 g. Large bakery mandazi are about 90 g. |
| Bread slice | 75 | 70 | KFCT white bread on a 28 g slice. |
| Maziwa lala, plain | 165 / 330 | 165 / 335 | Confirmed by KFCT. Rounding only. |
| Maziwa lala, sweetened | 240 / 480 | 230 / 465 | Small change. Still an estimate until checked against a label. |
| Soda | 130 / 210 | 130 / 215 | Confirmed by the Coca-Cola Kenya label (43 kcal/100 ml). |
| Tea with milk + 1 tsp sugar | 60 | 70 | About 80 ml of whole milk plus 4 g sugar. Half-milk chai is about 105. |
| Tea, no sugar | 5 | 5 (black) / 55 (with milk) | Added a milk-tea row, since "no sugar" usually still means milk. |
| Boiled egg | 75 | 65 | KFCT 134 kcal/100 g on a 50 g medium Kenyan egg. |
| Sukuma wiki | 60 / 100 / 150 | 55 / 80 / 135 | KFCT stir-fried kale is 54 kcal/100 g. Oily versions are higher. |
| Beans / ndengu stew | 200 / 300 / 400 | 165 / 275 / 385 | KFCT bean and ndengu stews are about 110 kcal/100 g. |
| Githeri | 300 / 450 / 600 | 390 / 550 / 785 | KFCT stewed githeri is 157 kcal/100 g, and plates are heavy. |
| Chips | 300 / 450 / 650 | 360 / 600 / 840 | About 240 kcal/100 g on 150 / 250 / 350 g plates. The old guesses implied very small plates. |
| Samosa | 250 | 290 | KFCT meat samosa is 443 kcal/100 g on a 65 g samosa. |
| Banana | 100 | 105 | Rounding. A small sweet banana is about 60. |
| Orange | 100 | 65 | KFCT orange is 42 kcal/100 g, so a medium orange is about 65. |

## Open questions

- Portion weights for ugali, chips, githeri and pilau have the biggest effect on daily totals. Weigh a typical plate once to fix them.
- Check the label for sweetened lala (Brookside or KCC). I could not find it online.
- Chapati and mandazi vary most with oil. If the app gets an "oily / light" toggle, these two foods and sukuma would benefit most.
- KFCT fibre for ugali (4 g/100 g) is high for sifted flour. Treat ugali fibre as rough.
