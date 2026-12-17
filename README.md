# Dom · Studio 3D

Otwórz [index.html](index.html) w przeglądarce. Aplikacja działa lokalnie i na statycznym serwerze. Nie wymaga instalacji pakietów ani pobierania bibliotek z sieci.

## Projekt

W menu **Projekt** zapiszesz i wczytasz plik JSON oraz cofniesz i ponowisz edycje. Skróty to Ctrl+Z oraz Ctrl+Y. Notatkę w zakładce Osprzęt zatwierdzisz, opuszczając pole tekstowe. Zapis dotyczy bieżącego modelu domu. Szczegóły zawiera [ARCHITECTURE.md](ARCHITECTURE.md).

## Electrical Studio

Przy ikonie domu wybierz **Electrical Studio** lub otwórz je z zakładki **Osprzęt**. Lewy panel filtruje istniejące punkty według pomieszczenia, typu, numeru i nazwy. Kliknij punkt w katalogu albo na modelu. Po prawej zobaczysz właściwości, przypisane obwody i ustawienia warstw. Na mniejszych ekranach oba panele otwierają się przyciskami na dolnym pasku.

- **Edycja** pozwala zmieniać notatki. Opuść pole, aby zatwierdzić zmianę. Zapisz projekt w menu Projekt, aby zachować ją w pliku.
- **Podgląd** udostępnia właściwości do odczytu i pozwala zmieniać widok.
- **Symulacja** pozwala przełączać przypisane grupy świateł przyciskami obwodów. Zmiany dotyczą wspólnego modelu i można je wycofać.
- Linie ciągłe wyróżniają połączenia wybranego punktu, przerywane pokazują pozostałe powiązania. Są schematem przypisań łączników do lamp. Dokumentacja nie zawiera tras przewodów.
- Przezroczystość ścian i widoczność warstw Studio są ustawieniami widoku na czas sesji. Wybierz **Dom · Studio 3D**, aby wrócić do standardowego widoku.

### Biblioteka typów

W lewym panelu Electrical Studio wybierz **Biblioteka typów**. Wyszukaj komponent, wybierz egzemplarz i obróć jego model suwakiem. Karty są też dostępne z przycisków modułów w panelu właściwości. Stan demonstracyjny na karcie nie wpływa na instalację.

[Format katalogu, dodawanie typów i analiza licencji QElectroTech](COMPONENT_CATALOG.md)

## Oświetlenie

- Wybierz kondygnację. Przyciski „Włącz wszystkie” i „Wyłącz wszystkie” obejmują całą wybraną kondygnację, niezależnie od wyszukiwania. W obu widokach całego domu obejmują 39 obwodów.
- Przełącznik po prawej steruje obwodami widocznymi w danym pokoju. Kliknij nazwę pokoju, żeby rozwinąć listę.
- Żarówka pod modelem włącza znaczniki. Kliknięcie znacznika przełącza cały obwód przypisany do punktu. Widoczność opraw w 3D jest niezależna od światła.
- Pora dnia reguluje światło otoczenia. Suwak zmienia jasność wszystkich lamp. Rzuty instalacji i widok sufitu mają dodatkowe doświetlenie ułatwiające odczyt.
- Obracaj dom przeciągnięciem. Do przesuwania użyj prawego przycisku myszy lub Shift. Kółko przybliża widok wokół kursora. Na ekranie dotykowym przesuwaj i skaluj dwoma palcami.

## Model światła

Dane obejmują 108 punktów. Dłuższe oprawy i taśmy LED są dzielone na próbki wzdłuż elementów modelu. Silnik wylicza kierunek i natężenie światła w siatce 3D z oddzielnymi warstwami dla każdej kondygnacji i barwy 2700 K lub 3000 K. Uwzględnia odległość, kierunek świecenia i przesłanianie przez ściany oraz pełne drzwi. Zmiana wysokości przekroju i ukrycie drzwi zmieniają widok, a przegrody nadal ograniczają światło.

WebGL 2 interpoluje te wartości na powierzchniach i przyciemnia miejsca styku brył. Bez WebGL aplikacja przechodzi na uproszczone cieniowanie płaszczyzn w Canvas 2D. Moc i rozsył są szacunkowe. Model nie odwzorowuje pełnych cieni od wyposażenia ani wielokrotnych odbić i nie służy do obliczania luksów. Pozycje robocze i rozbieżności opisano w danych projektu.

## Pliki i testy

- `src/lighting.js` zawiera źródła, parametry i obliczenia światła.
- `src/renderer.js` obsługuje WebGL 2, a `src/model.js` geometrię, przekroje, etykiety i tryb Canvas.
- `src/core/` zawiera rdzeń, a `src/studios/` moduły paneli. Szczegóły opisuje [architektura](ARCHITECTURE.md).
- `assets/model.js` zawiera model oraz katalog. Pliki z `assets/drawings/` są ładowane na żądanie.
- Polecenie `node tests/lighting.cjs` sprawdza źródła, obwody, przypisania pięter i barw, przykładową przegrodę oraz obecność rysunków.

## GitHub Pages

Umieść `index.html`, `style.css`, `electrical.css`, `src/`, `vendor/` i `assets/` w katalogu głównym publikowanej gałęzi. W ustawieniach Pages wybierz publikację z tej gałęzi i katalogu `/ (root)`. Ścieżki są względne. Oryginał `dom_model_3d_v23.html` pozostaje kopią lokalną pomijaną przez Git.

Przed publiczną publikacją sprawdź, czy chcesz udostępnić cały układ domu, dokumentację instalacji i wizualizacje. Wszystkie materiały w katalogu publikacji będą dostępne dla odwiedzających.

### Rozmieszczanie komponentów

1. W Electrical Studio wybierz **Edycja**, kondygnację i widok. Do pracy na jednej ścianie wybierz **Ściana** i numer rysunku.
2. Użyj **Dodaj komponent** lub **Umieść w modelu** w bibliotece. Wybierz powierzchnię w panelu właściwości. Kliknij model, aby zatwierdzić podgląd. Na telefonie panel otwiera przycisk **Właściwości**.
3. Wpisz X, Z i wysokość w mm lub przeciągnij dodany element. Wartości wpisywane ręcznie omijają siatkę. Przy ścianie oś prostopadła dopasowuje się do lica. W rzucie obowiązuje wpisana wysokość. Siatka 0 wyłącza krok, Alt pomija również przyciąganie do punktów. Esc zamyka edytor.
4. W polu **Ramka** dodaj moduł albo połącz już rozmieszczone gniazda i łączniki. Użyj **Zastosuj** po edycji pól lub kąta. Ostrzeżenie o kolizji pozwala kontynuować projektowanie.
5. Plik zapisz i odczytaj w menu **Projekt**. Narzędzia edycji dotyczą warstwy dodanych elementów. Oryginalny osprzęt domu służy jako odniesienie.

### Trasy przewodów

1. W **Electrical Studio → Edycja → Trasy instalacji** wybierz **Korytarz**. Kliknij co najmniej dwa punkty na ścianie lub suficie, także na skosie. Zacznij i zakończ na punktach instalacji, do których chcesz podłączyć przewód. Alt pomija przyciąganie do przyłączy i końców korytarzy.
2. Ustaw sposób prowadzenia lub wybierz punkt i popraw jego współrzędne w mm. Każdy odcinek musi leżeć na ścianie lub suficie. Przy zmianie powierzchni dodaj punkt na ich styku. Wybierz **Zapisz trasę**.
3. Po zapisaniu korytarza wybierz **Przewód** lub **Dodaj do korytarza** w bibliotece. Wskaż A i B na modelu lub z list. Podaj identyfikator obwodu, przekrój, liczbę żył i zapas montażowy w metrach. Typy katalogowe są demonstracyjne.
4. Wybierz **Dołącz korytarz** albo **Zaproponuj trasę**. Propozycja wymaga akceptacji. Można dołączyć kilka korytarzy, jeżeli ich końce się stykają. W razie potrzeby wybierz korytarz na liście trasy i użyj **Odwróć**. Zatwierdź przez **Zapisz trasę**. Plik JSON zapiszesz w menu **Projekt**.
5. Strzałki wskazują kierunek A → B. Schemat i trasy fizyczne mają osobne przełączniki widoczności. W szczegółach **Odcinki i kolizje** znajdziesz długości i ostrzeżenia.

Długość geometryczna obejmuje część korytarza między przyłączami. Zapas jest osobną wartością na przewód. Analiza geometryczna wymaga osobnego sprawdzenia technicznego i zgodności z normami.

Starsze pliki bez tras nadal się otwierają. Pliki z przewodami poza korytarzem lub korytarzami niespełniającymi reguł są odrzucane przed zmianą projektu.

### Rozdzielnica i obwody

1. W **Electrical Studio → Edycja → Rozdzielnica i obwody** wpisz nazwę i wybierz fazę lub układ trójfazowy. Kliknij **Dodaj obwód**. Aby zmienić istniejący wpis, wybierz go z listy i użyj **Zmień**.
2. Ustaw liczbę rzędów i miejsc DIN. Wybierz pole, typ aparatu, oznaczenie i szerokość. Wpisz parametry, ich źródło i status. Aby przenieść aparat, kliknij go, wskaż wolne pole i zapisz zmianę.
3. Na karcie **Elementy** przypisz osprzęt, oprawy, urządzenia lub dodane punkty z modelu. Dodaj osobne węzły rozgałęzień w razie potrzeby.
4. W **Połączeniach** określ zaciski A i B, rodzaj połączenia i rolę żyły. Możesz powiązać ją z konkretną żyłą przewodu między tymi punktami. Lista tras jest filtrowana według obu końców. Połączenia wewnętrzne wprowadza się jawnie.
5. Otwórz **Schemat** oraz **Diagnostykę**. Wolny zacisk nie ma krawędzi. Element bez drogi do źródła nie ma żadnego zacisku osiągalnego od źródła swojego obwodu. Znak wykrzyknika i przerywany pierścień wskazują te elementy na modelu. **Pokaż w 3D** wyróżnia przypisane punkty i powiązane trasy na oglądanej kondygnacji. Zmień piętro, aby zobaczyć dalszą część obwodu.
6. Zapisz plik w menu **Projekt**. Rozdzielnica, przypisania i połączenia korzystają ze wspólnej historii zmian.

Katalog zawiera dane demonstracyjne. Liczba pól w edytorze jest ustawieniem widoku rozdzielnicy. Program nie dobiera aparatury ani przekrojów. Status weryfikacji jest deklaracją użytkownika. Diagnostyka dotyczy grafu i nie potwierdza prawidłowości elektrotechnicznej.
