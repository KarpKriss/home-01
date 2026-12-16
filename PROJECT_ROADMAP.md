# Plan rozbudowy House Studio

## Etap 1 · Zrealizowany

- Wspólna scena, kamera ortograficzna i rejestry budynku.
- Cztery moduły z panelami oraz wspólnym mechanizmem aktywacji i rysowania.
- Electrical Studio z rzutami, wyborem osprzętu i notatkami.
- Projekt JSON v1, walidacja przed odczytem i historia zmian w sesji.
- Deklaracje pól zapisu w deskryptorach Studio z obsługą wcześniejszych zapisów v1.
- Testy oświetlenia i regresji w przeglądarce, w tym montaż próbnego piątego modułu oraz wycofanie nieudanej inicjalizacji.

## Etap 2 · Edycja osprzętu

1. Powiązać punkty z rzeczywistymi odcinkami ścian. Zweryfikować miejsca oznaczone jako robocze i konflikty danych.
2. Zdefiniować dopuszczalne przesunięcia, wysokość montażu i sposób obsługi otworów. Zapisać modyfikacje względem modelu bazowego.
3. Dodać podgląd przesunięcia i zatwierdzenie pojedynczym poleceniem historii. Wprowadzić migrację zapisu v1.

Kryterium odbioru obejmuje zgodny wynik na rzucie, widoku ściany i w 3D po edycji, cofnięciu, ponowieniu i ponownym otwarciu pliku.

## Etap 3 · Dane przestrzenne i rozszerzenia

- Uzupełnić obrysy pomieszczeń i relacje z przegrodami na podstawie zweryfikowanych rzutów.
- Przenieść pozostałe globalne ustawienia widoku do stanu rdzenia. Przygotować migrację między wersjami schematów modułów, gdy pojawią się niezgodne formaty danych.
- Rozważyć adapter dodatkowych brył Three.js do obecnego renderera po pomiarze wydajności i porównaniu oświetlenia.

Kryterium odbioru stanowi odczyt dokumentu sprzed zmiany schematu oraz zachowanie wszystkich jego danych po migracji i ponownym zapisie.

## Etap 4 · Publikacja

Przygotować automatyczne testy na GitHubie, ustalić zakres udostępnianej dokumentacji i sprawdzić witrynę z podkatalogu. Publikacja wymaga osobnej decyzji właściciela.
