# Architektura House Studio

## Uruchamianie

Aplikacja pozostaje statyczną stroną. Kolejność skryptów w `index.html` wyznacza kolejność inicjalizacji. Obiekt `window.HouseStudio` udostępnia wspólne usługi, a `src/app.js` łączy je z interfejsem. Skrypty działają lokalnie bez serwera i kompilacji.

## Scena i budynek

`src/core/runtime.js` tworzy jedną `Scene`, dwie grupy kondygnacji oraz `OrthographicCamera`. Grupy wskazują obiekty źródłowe w `userData.objects`. Położenie i widoczność kondygnacji sterują przekrojami. Macierz kamery wyznacza osie projekcji wykorzystywane przez WebGL i Canvas. Jednostką jest metr, a oś Y oznacza wysokość.

`vendor/three.js` pochodzi z `three@0.180.0/build/three.core.min.js`. Lokalna otoczka zastępuje eksport ES modułu obiektem `HouseThree` udostępniającym Scene, Group, OrthographicCamera, Vector3, Matrix4, Raycaster i Box3. Licencję zawiera `vendor/three.LICENSE.txt`.

`src/model.js` filtruje bryły i przycina ściany. `src/renderer.js` grupuje geometrię według przezroczystości i renderuje ją w WebGL 2. `src/lighting.js` zachowuje pole światła, przesłanianie i obie temperatury barwowe. Tryb Canvas korzysta z tych samych danych. Model pozostaje zestawem rekordów renderowanych zbiorczo. Samo dodanie dowolnego Mesh do Scene nie narysuje go w tym rendererze. Dodatkowe oznaczenia modułów można rysować w warstwie Canvas.

| Rejestr | Klucz i zakres |
| --- | --- |
| `objects` | Trwałe `uid` zapisane w `assets/model.js`. Kopie przekrojów zachowują klucz źródła. |
| `walls` | Podzbiór brył typu wall. Jeden odcinek fizyczny może składać się z kilku brył. |
| `wallViews` | Numery rysunków widoków ścian. Pole `wall` osprzętu odwołuje się do widoku. |
| `floors` | 0 i 1. Tryby 2 oraz 3 pokazują budynek razem lub z rozsunięciem. |
| `rooms` | Kondygnacja i kod z etykiety. Współrzędne wskazują etykietę. Źródło nie dostarcza pełnych wielokątów pomieszczeń. |
| `electrical`, `fixtures`, `furniture` | Oryginalne identyfikatory punktów elektrycznych, świetlnych i katalogu mebli. |

Rejestry zawierają referencje do jednego modelu. Plik projektu przechowuje tylko stan nałożony na model bazowy. Do nawigacji służy `core.openFloor(0)`. Po zmianie geometrii wywołaj `core.invalidate()`, a po zmianie nakładki `core.draw()`. Oba wywołania są łączone w jednej klatce. Część stanu nawigacji i presetów nadal współdzielą klasyczne skrypty `model.js`, `views.js` i `app.js`.

## Moduły, warstwy i zdarzenia

`StudioRegistry` przechowuje deskryptory pod unikatowymi identyfikatorami. `StudioManager.mount` rejestruje moduł z przyciskiem, panelem i opcjonalnymi metodami. `init(core, signal)` wiąże zdarzenia. `activate` oraz `deactivate` przełączają narzędzia. `render(camera, objects)` rysuje nakładkę po wyrenderowaniu domu. `unmount` odłącza sygnał, wywołuje `dispose` i usuwa rejestrację. Menu jest niezależne od widoczności warstw, więc zmiana zakładki zachowuje rzut.

- `building.js` obsługuje posadzki, widoki ścian i etykiety.
- `lights.js` obsługuje obwody, rzuty oraz znaczniki.
- `electrical.js` odpowiada za osprzęt, wybór punktów, połączenie z obwodami i notatki. Powiązanie ze ścianą otwiera istniejący widok. Punkty źródłowe stanowią odniesienie dla nowych punktów montażowych.
- `workspace.js` rozszerza Electrical Studio o osobny układ paneli. Korzysta z cyklu życia `electric`, wspólnej kamery, rejestrów i historii. `core.workspace` dostarcza tymczasowe ustawienia widoczności. W WebGL przezroczyste ściany mają osobny przebieg głębokości, a Canvas stosuje przezroczystość do płaszczyzn. Warstwa schematu pokazuje powiązania logiczne. Osobna nakładka pokazuje fizyczne trasy przewodów.
- `interior.js` obsługuje katalog, zbliżenia i wyróżnianie mebli.

`core.layers.visible(id)` odczytuje stan, a `core.layers.set(id, boolean)` wykonuje tę samą operację co kontrolka. Identyfikatory odpowiadają polom wyboru w panelach. Presety nawigacji mogą tymczasowo zmienić kilka kontrolek.

```js
const core = window.HouseStudio
const unsubscribe = core.events.on('floor:changed', mode => console.log(mode))
core.manager.activate('electric')
core.openFloor(1)
core.layers.set('electricalLabels', true)
unsubscribe()
```

Zdarzenia obejmują `studio:mounted`, `studio:active`, `studio:unmounted`, `floor:changed`, `layer:changed`, `lights:changed`, `history:changed`, `project:changed` oraz `project:loaded`. Trzeci argument `events.on` przyjmuje sygnał życia modułu. Publikacja odbywa się przez `events.emit(type, detail)`.

## Zapis i historia

`core.project.snapshot()` zwraca JSON zgodny z formatem `house-studio`, wersją 1 i bazą `dom-v23`. Zawiera `floor`, `cut`, `sky`, `brightness`, mapy logiczne `circuits` i `layers` oraz `notes` indeksowane identyfikatorami osprzętu. Notatka ma najwyżej 500 znaków. `project.load(data)` sprawdza wersję, klucze i zakresy przed zmianą stanu, otwiera standardowy widok kondygnacji i czyści historię. Format nie zawiera kamery, aktywnego zbliżenia, historii, geometrii ani obrazów. Użytkownik zapisuje plik jawnie.

`core.edit(patch)` przyjmuje pełne wartości zmienianych pól ustawień. `core.switchLights(ids, value)` zmienia wiele obwodów jako jedną operację. Historia przechowuje do 100 poleceń w sesji. Nowa edycja usuwa kolejkę ponawiania. Historia obejmuje obwody, jasność, porę dnia, ręczne przełączanie warstw i notatki. Preset dachu, przekrój, kamera, zmiana kondygnacji oraz zbliżenia są nawigacją. Edycja kontrolki zakresu jest zatwierdzana po zakończeniu ruchu.

## Dodawanie danych Studio

Rdzeń rejestruje pola z deskryptora przed wywołaniem `init`. Poniższy przykład zakłada istniejący panel i przycisk. W aplikacji wiązanie ich z deskryptorem wykonuje pętla w `src/app.js`.

```js
const exampleStudio = {
  id: 'example',
  projectFields: {
    exampleCount: {
      initial: 0,
      validate: value => Number.isInteger(value) && value >= 0
    }
  },
  init(core, signal) {
    const button = this.panel.querySelector('button')
    const refresh = () => {
      button.textContent = String(core.project.read('exampleCount'))
    }
    core.events.on('project:changed', refresh, signal)
    button.addEventListener('click', () => {
      core.edit({ exampleCount: core.project.read('exampleCount') + 1 })
    }, { signal })
    refresh()
  }
}
```

- Nazwa pola zaczyna się małą literą łacińską i zawiera litery łacińskie lub cyfry. Nazwy pól rdzenia oraz innych modułów są zarezerwowane.
- Walidator przyjmuje wartość i rdzeń. W Electrical Studio sprawdza identyfikatory punktów oraz długość notatek. Klucz `notes` zachowuje dotychczasowe miejsce w JSON v1.
- `project.read` zwraca kopię. Zmiany przez `edit` trafiają do wspólnej historii. Odmontowanie pozostawia schemat i wartości w sesji, dzięki czemu nadal działają eksport i cofanie zmian.
- Brak pola modułu w starszym pliku oznacza jego wartość początkową. Nieznane pola powodują odrzucenie pliku przed podmianą stanu, aby kolejne zapisanie nie usunęło cudzych danych.
- Jeśli `init` zgłosi wyjątek, menedżer usuwa rejestrację, nowe pola i nasłuchy podpięte przez sygnał. Moduł sam odpowiada za pozostałe skutki uboczne. Błąd aktywacji przywraca poprzedni panel.

Test `tests/studio.cjs` montuje dodatkowy moduł próbny i weryfikuje obsługę błędu inicjalizacji, współdzielony model, odłączenie nasłuchów, historię oraz odczyt wcześniejszego zapisu.

## Katalog komponentów

`core.catalog` oddziela definicje typów od instancji zawierających trwałe odwołania do `core.objects`. Pliki `assets/types.v1.js` i `assets/instances.v1.js` mają niezależną wersję od zapisu użytkownika. Moduł `src/studios/library.js` działa w cyklu życia Electrical Studio. [Dokumentacja katalogu](COMPONENT_CATALOG.md) opisuje pola, powiązania, podgląd i zasady dodawania elementów.

## Montaż w Electrical Studio

Skrypt `src/studios/surfaces.js` tworzy `core.mounts`. Powierzchnie powstają z podłużnych ścian i prostokątnych nadproży, stref posadzki oraz spodów płyt sufitowych i skosów. Identyfikator zawiera UID bryły i oznaczenie strony. W lokalnej otoczce Three.js 0.180.0 udostępniono dwa istniejące eksporty Raycaster i Box3. Raycaster używa kamery wspólnej sceny oraz przecięć promienia z trójkątami. W rzucie i przy krawędzi przekroju działa też przyciąganie do najbliższego lica. Położenie dotyczy osi montażu, na wysokości od wykończonej posadzki.

`src/studios/placement.js` rysuje w nakładce bryły katalogowe i symbole w projekcji tej samej kamery. Oznaczenia widać również przez meble. Zatwierdzenie podglądu zapisuje jedną operację przez `core.edit`. Źródłowe modele i oznaczenia pozostają bez zmian. Pole `placements` jest opcjonalnym rozszerzeniem JSON v1. Starszy plik otwiera się z pustą listą. Każdy rekord zawiera trwałe `id`, `surfaceId`, `roomId`, `floor`, współrzędne `x,y,z` w metrach, `angle` w stopniach wokół normalnej oraz uporządkowane identyfikatory typów `modules`. Ramka jest jedną instancją montażową. Wczytanie weryfikuje powiązania, położenie osi, dozwolone typy i unikalność ID.

Przydział pokoju wynika z widoku ściany lub najbliższej etykiety, z możliwością ręcznej korekty. Wymiary ścienne odnoszą się do zakresu widoku lub końców odcinka i obrysów drzwi oraz szyb na tej ścianie. Poza ścianami wyświetlana jest odległość pozioma od najbliższego narożnika widoków i przestrzenna od drzwi i szyb. Kolizje są orientacyjne i korzystają z osiowych obwiedni Box3. Walidacja punktu nie gwarantuje zmieszczenia całego obrysu na podłożu.

Test `node tests/placement.cjs` wymaga Chrome i Playwright jak test Studio.

## Cable Routing Engine

`src/studios/routing.js` udostępnia `core.routing`. `src/studios/route-editor.js` odpowiada za szkic, wskazywanie, panel, propozycje oraz nakładkę Canvas. Przewód fizyczny jest osobnym rekordem. Jego etykieta `circuit` nie dopisuje połączeń logicznych, nie łączy zacisków i nie steruje obwodami oświetlenia.

Pole projektu `routing` ma własną wersję 1, tablicę `cables` i tablicę `corridors`. Brak pola w starszym pliku oznacza puste tablice. Walidator pola otrzymuje jako trzeci argument cały wczytywany projekt, dzięki czemu sprawdza końce przewodów względem rozmieszczenia z tego samego pliku. Zmiany zatwierdzane przez `core.edit` podlegają historii.

- Przewód ma trwałe `id`, katalogowe `typeId`, `sectionMm2`, `cores`, `reserveM`, `circuit`, `from`, `to`, `style` i `route`. Końce odwołują się do punktów osprzętu, oświetlenia lub własnego rozmieszczenia. Zmiana pozycji końca wymaga zachowania przyłącza na korytarzu. Typy kategorii cable są wykluczone z montażu pojedynczych komponentów.
- Korytarz ma `id`, `name`, `style` i `route`. Jego punkty zawierają `x,y,z` w metrach, `floor` i wymagane `surfaceId` ściany lub sufitu. Przewód zawiera wyłącznie niepustą listę odwołań `{corridorId, reverse}`. Korytarze nie zawierają innych korytarzy.
- Walidacja sprawdza pokrycie całego odcinka przedziałami współpłaszczyznowych powierzchni, także dla automatycznych załamań. Otwór lub przerwa między piętrami przerywa ciągłość. Korytarze muszą stykać się końcami. Przyłącza bazowe są rzutowane na lico ściany w granicy 10 cm lub na powierzchnię montażową oprawy w granicy 35 cm. Tolerancja dopasowania osi przyłącza do łamanej wynosi 1 mm. Pozycja na łamanej wyznacza początek i koniec mierzonego fragmentu bez dodatkowych odcinków. Format JSON pozostaje w wersji 1 ze ściślejszą walidacją przy imporcie.
- `geometry` rozwija łamaną w układzie budynku z wykorzystaniem rzeczywistej rzędnej kondygnacji w modelu. Style `xzy` i `yzx` wyznaczają kolejność osi. Styl `direct` łączy punkty odcinkiem w przestrzeni. Długości są sumowane przed zaokrągleniem. Zapas w metrach dodawany jest raz na przewód. Korytarz nie dodaje własnej długości do zestawienia.
- `propose` porównuje długości przejścia przez jeden korytarz między przyłączami w obu kierunkach, opcjonalnie spośród wszystkich zapisanych korytarzy. Nie optymalizuje sieci wielu korytarzy i nie omija automatycznie przeszkód. Wiele korytarzy można połączyć ręcznie. Odrzucenie zostawia pierwotny szkic, akceptacja wymaga jeszcze zapisu.
- `collisions` sprawdza przecięcia skończonych odcinków osi przewodu z wnętrzem osiowych obwiedni wybranych brył budynku. Pomija samo dotknięcie powierzchni. Przy skosach, otworach i nietypowych kształtach możliwe są niedokładności. Analiza nie uwzględnia średnicy przewodu, promieni gięcia ani wymogów technicznych.

Test integracyjny `node tests/routing.cjs` wymaga Chrome i Playwright.

## Graf instalacji i rozdzielnica

`src/studios/graph.js` udostępnia `HouseStudio.installation`. Metoda `build(installation, placements, routing)` zwraca rejestr wolnych i użytych komponentów, mapę zajętości DIN i osobne grafy obwodów. Przykład odczytu w konsoli aplikacji

```js
const project = HouseStudio.project.snapshot()
const model = HouseStudio.installation.build(project.installation, project.placements, project.routing)
```

- Pole `installation` w JSON projektu v1 ma własną wersję 1, rozmiar rozdzielnicy i tablicę obwodów. Brak pola w starszym pliku oznacza pusty rejestr. Dane oświetlenia `circuits` i etykieta trasy `circuit` nadal funkcjonują osobno.
- Obwód przechowuje identyfikator, nazwę, fazy, przypisane instancje, aparaty DIN, węzły rozgałęzień i jawne krawędzie. Każdy obwód ma własne logiczne źródło z wybranymi fazami oraz N i PE. Jedna instancja może należeć do jednego obwodu. Dodana ramka jest jednostką przypisania, z odrębnymi zaciskami poszczególnych modułów. Zmiana składu przypisanej ramki wymaga wcześniejszego usunięcia przypisania.
- `vertices` zawiera urządzenia i zaciski. Klucz zacisku to para identyfikatora właściciela i etykiety, kodowana jako JSON. Własność zacisku nie przewodzi. `adjacency` jest nieskierowana i obejmuje wyłącznie przewodzące krawędzie `internal` i `core`. W obrębie jednego zacisku role żył muszą być spójne. `reached` opisuje osiągalność od wszystkich zacisków źródła. Nie uwzględnia stanu przełączników, prądów ani działania aparatu.
- Żyły z fizycznym odniesieniem mają `cableId` i numer `core` od 1. Para jest unikalna w całym projekcie. Walidator sprawdza końce trasy oraz dostępność żyły. Zmiana przewodu nie może osierocić istniejącej krawędzi. Pozostałe żyły opisują wyłącznie połączenia logiczne.
- Urządzenia DIN mają pozycję i szerokość w modułach, opis parametrów znamionowych, źródło oraz status `unverified`, `demo` lub `verified`. W nowych trasach pola `source` i `status` dotyczą liczby żył i przekroju. Starsze trasy bez tych pól traktowane są jako niezweryfikowane bez znanego źródła. Edycja danych technicznych cofa wcześniejsze potwierdzenie.
- `src/studios/board.js` przelicza schemat SVG i wyróżnienia po zmianach projektu. Nie zapisuje widoku ani obliczonych grafów. Walidacja, historia i serializacja przebiegają przez `core.edit`.

Testy jednostkowe uruchamia `node --test tests/graph.test.cjs`. Integrację edytora, schematu, zapisu i fizycznych tras sprawdzają `node tests/board.cjs` i `node tests/routing.cjs`.
