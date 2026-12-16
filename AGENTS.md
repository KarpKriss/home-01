# House Studio

## Praca z projektem

- Zachowaj możliwość otwarcia `index.html` przez `file://` i z podkatalogu GitHub Pages. Używaj względnych ścieżek i klasycznych skryptów w kolejności z HTML.
- Przed zmianami przeczytaj [ARCHITECTURE.md](ARCHITECTURE.md) i sprawdź stan katalogu. Kopia `dom_model_3d_v23.html` jest materiałem źródłowym poza publikacją.
- Traktuj rzuty, wizualizacje i układ domu jako dane prywatne. Nie publikuj ich bez decyzji właściciela.
- Nie generuj ponownie istniejących `uid`. Nowe elementy potrzebują własnych trwałych identyfikatorów. Nie używaj indeksu tablicy, współrzędnych ani UUID obiektu Three.js jako klucza zapisu.
- Zmiany materiałów, wysokości i parametrów światła wprowadzaj wyłącznie w zadaniach dotyczących tych danych. Zachowaj kolejność brył i obsługę Canvas.
- Nowy moduł umieść w `src/studios/`. Dodaj przycisk i panel, zarejestruj deskryptor w `src/app.js`. Korzystaj z jednego rdzenia, kamery i pętli renderowania. Sprzątaj nasłuchy przy odmontowaniu przez `signal` albo `dispose`.
- Pola modułu zadeklaruj w `projectFields` deskryptora. Wybierz unikatowe nazwy i wartości zgodne z JSON. Walidator powinien być czystą funkcją. Dane czytaj przez `core.project.read(key)`. Zachowaj możliwość otwierania starszych plików.
- W `init` podpinaj nasłuchy przy użyciu przekazanego sygnału. Nie wykonuj edycji w trakcie inicjalizacji. Sprawdź odłączenie modułu podczas korzystania z jego planu i ponowny montaż bez powielania obsługi zdarzeń.
- Edycje prowadź przez `core.edit`. Nowe pola zapisu wymagają walidacji, obsługi historii, testu odczytu i decyzji o wersji. Nie wstawiaj danych z JSON do HTML.
- Zmiany dystrybucji Three.js dokumentuj wraz z wersją i licencją w `vendor/`.

## Weryfikacja

1. Uruchom `node tests/catalog.cjs` oraz `node tests/lighting.cjs` w katalogu głównym.
2. W środowisku z Playwright i Chrome uruchom `node tests/studio.cjs`. Chrome musi mieć możliwość pobrania pliku testowego do katalogu tymczasowego.
3. Po zmianach widoku porównaj te same kadry obu pięter, planów, zbliżeń i widoku rozsuniętego. Sprawdź obsługę na małym ekranie.
4. W podsumowaniu wymień zmienione pliki, wykonane testy i ograniczenia.
