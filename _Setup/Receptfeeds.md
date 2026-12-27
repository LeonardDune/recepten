# Receptfeeds

De routine "Recept Monitor" leest dit bestand elke avond. Een site erbij of eraf: pas de tabel aan. Zet bij `aan` nee om een site over te slaan.

| site | feed | aan | opmerking |
|---|---|---|---|
| Smitten Kitchen | http://feeds.feedburner.com/smittenkitchen | ja | smittenkitchen.com/feed/ stuurt hiernaar door |
| Saveur | https://www.saveur.com/feed/ | ja | ook artikelen; recept staat vaak volledig in de feed |
| The Pasta Project | https://www.the-pasta-project.com/feed/ | ja | |
| Italian Food Forever | https://italianfoodforever.com/feed/ | ja | ook artikelen |
| China Sichuan Food | https://www.chinasichuanfood.com/feed/ | ja | porties en tijden ontbreken soms |
| Spanish Sabores | https://spanishsabores.com/all-recipes/feed/ | ja | feed bevatte op 27-12-2026 niets nieuwer dan januari 2025 |
| Isabel Eats | https://www.isabeleats.com/feed | ja | Mexicaans |
| Muy Bueno | https://muybuenoblog.com/feed/ | ja | Mexicaans |
| Culy | https://www.culy.nl/recepten/feed/ | nee | geblokkeerd voor Claude; zelf clippen |
| BBC Good Food | https://www.bbcgoodfood.com/recipes/feed/atom | nee | geblokkeerd voor Claude; zelf clippen |

## Regels

- Alleen items van de laatste 10 dagen (publicatiedatum in de feed).
- Alleen een pagina met één recept. Artikelen, lijstjes en productkeuzes: overslaan.
- Hoogstens 10 recepten per keer, de oudste eerst. De rest komt de volgende avond.
- Een link die hieronder staat of al `source` is van een recept, wordt niet opnieuw gelezen.

## Overgeslagen links

| datum | link | reden |
|---|---|---|
