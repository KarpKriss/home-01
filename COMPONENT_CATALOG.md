# Katalog komponentów Electrical Studio

## Dane i odpowiedzialność

Katalog jest lokalny i działa po otwarciu strony z dysku. Pliki w `assets/` zawierają pojedyncze przypisanie literału JSON do stałej. Dzięki temu przeglądarka nie pobiera plików przez `fetch` z adresu `file://`. To zaufane zasoby aplikacji. Nie wczytuj jako skryptu plików od użytkowników.

- [types.v1.js](assets/types.v1.js) zawiera format `house-studio/types`, wersję 1, kategorie, filtry punktów i typy.
- [instances.v1.js](assets/instances.v1.js) zawiera format `house-studio/instances`, wersję 1 i powiązania dla `dom-v23`.
- [catalog.js](src/core/catalog.js) waliduje dane przy starcie i tworzy indeksy `HouseStudio.catalog`. Dostępne są `types`, `instances`, `byType`, `byPoint` i `byObject`.
- [library.js](src/studios/library.js) obsługuje wyszukiwanie, podgląd brył, symbole i demonstrację przejść. Biblioteka nie zmienia geometrii, wartości obwodów ani wersji pliku projektu.

## Dodawanie typu

Skopiuj rekord w tablicy `types` i podaj nowy, stały `id`. Używaj liter ASCII, cyfr, łącznika, podkreślenia lub kropki. Wskaż klucz istniejącej kategorii albo dodaj go do `categories`. Lista biblioteki i filtry kategorii powstają z danych. Osobna tablica `filters` dotyczy skrótów na mapie osprzętu i zawiera klucz kategorii, nazwę ikony interfejsu oraz oznaczenie tekstowe.

| Pole | Znaczenie |
|---|---|
| `name`, `description` | Nazwa i krótki opis przeznaczenia |
| `geometry.sizeMm` | Trzy dodatnie wymiary demonstracyjne X, Y, Z w mm. Oś Y jest pionowa. |
| `model3d.primitive` | `box` lub `cylinder` dla typu bez rozmieszczenia |
| `symbol2d` | Autorska ścieżka SVG w układzie 24 × 24. Bez znaczników HTML. |
| `terminals` | Unikatowe nazwy portów demonstracyjnych. Brak zacisków lub danych oznacza pustą listę. |
| `ratings` | Parametry znamionowe z jednostką w nazwie pola. `null` oznacza brak potwierdzonych danych. |
| `states`, `transitions` | Pierwszy stan jest początkowy. Reguła wskazuje `before`, `event` i `after`. Dla pary stan i zdarzenie dozwolona jest jedna reguła. Brak reguły pozostawia poprzedni stan. |
| `manufacturer`, `model`, `unitPrice` | Opcjonalne. Cena zawiera nieujemne `amount` i trzyliterowe `currency`. Instancja może podać własne wartości. |
| `source`, `verification` | Pochodzenie danych i status `demo`, `unverified` lub `verified`. Przed nadaniem statusu zweryfikowanego wskaż dokumentację właściwego wariantu urządzenia. |

Typ bez instancji jest od razu dostępny w bibliotece. Aby powiązać go z budynkiem, dodaj rekord do `instances` z unikatowym `id`, kluczem `typeId` i niepustym `objectIds` z identyfikatorami brył jednej kondygnacji. Opcjonalne pola obejmują `room`, `pointId`, `groups`, `label`, `state` i `feedId`. Pole `feedId` wskazuje instancję przyłącza. Obrys instancji wylicza się z geometrii modelu. Może odpowiadać tylko frontowi zabudowy. Wymiary te nie są wymiarami montażowymi produktu.

## Zakres integracji

W modelu znajdują się 49 ramek, 113 modułów osprzętu, 108 punktów oświetlenia, 3 szyny i 8 urządzeń AGD. Łącznie 281 instancji odwołuje się do 921 istniejących brył. Jeden punkt LED może grupować kilka odcinków. Przypisanie przyłącza odzwierciedla opis punktu na rzucie, bez wnioskowania o parametrach instalacji. Oznaczenia producentów i modeli pochodzą z nazw części w V23. Należy je potwierdzić w dokumentacji. Dane znamionowe i ceny pozostawiono nieustalone.

Stany w karcie są demonstracją logiki typu. Ich zmiana nie steruje domem. Rzeczywisty stan grup oświetlenia w wizualizacji jest podany oddzielnie. Katalog nie sprawdza poprawności instalacji. Symbole własne są poglądowe i nie mają deklaracji zgodności z normą.

## Symbole QElectroTech

W tej wersji nie wykorzystano plików QElectroTech. Rozważanym źródłem jest [oficjalna kolekcja elementów](https://github.com/qelectrotech/qelectrotech-elements). [Warunki kolekcji](https://github.com/qelectrotech/qelectrotech-elements/blob/main/ELEMENTS.LICENSE) dopuszczają używanie, modyfikację i włączanie elementów do schematów elektrycznych bez dodatkowych warunków dotyczących licencji schematu. Rozpowszechnianie części kolekcji poza schematem, również po modyfikacjach, podlega CC BY 3.0. Bibliotekę symboli dostarczaną w aplikacji, w tym przekształcone ścieżki SVG, traktujemy jako taki przypadek. Licencje programu i elementów są odrębne, co potwierdza [strona projektu](https://qelectrotech.org/contact).

Przygotowanie symbolu do dystrybucji obejmuje następujące kroki.

1. Zapisz wersję repozytorium i adres źródłowego pliku. Sprawdź jego metadane autora oraz licencji i zachowaj informacje o prawach. Zobacz [dokumentację właściwości elementu](https://download.qelectrotech.org/qet/manuals/html/users/element/properties/element_author.html).
2. Uwzględnij oznaczenie „The QElectroTech team” zgodnie z [wyjaśnieniem projektu](https://www.qelectrotech.org/wiki_new/doc/elements_license) oraz wskazanych twórców, tytuł, jeżeli podano, odnośnik źródłowy i informację o zmianach. Dołącz [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/legalcode.en) lub jej adres. Nie sugeruj rekomendacji ze strony twórców.
3. Umieść te dane przy symbolu i w dołączonym wykazie atrybucji. Zachowaj je w eksporcie biblioteki. Przykładowy wpis może mieć postać „[tytuł] — The QElectroTech team, [autorzy], [adres pliku], CC BY 3.0, [adres licencji]. Zmiany obejmują konwersję do SVG i skalowanie”.
4. Technicznie można przekształcić grafikę do ścieżek wektorowych podczas przygotowywania katalogu. Zweryfikuj orientację, teksty i porty oddzielnie. Obecny format obsługuje jedną ścieżkę z wieloma podścieżkami. Zachowanie złożonych stylów lub tekstów może wymagać rozszerzenia formatu.

## Testy

Uruchom `node tests/catalog.cjs`, `node tests/lighting.cjs` i w środowisku z Chrome i Playwright `node tests/studio.cjs`. Sprawdzenie dodawania nowego typu używa kopii danych w pamięci.
