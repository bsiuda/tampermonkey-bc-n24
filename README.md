# BC N24 Tampermonkey Script

Userscript do Business Central rozwijany pod Tampermonkey.

![Version](https://img.shields.io/badge/version-1.6.0-0a7b83?style=flat-square)
![Tampermonkey](https://img.shields.io/badge/Tampermonkey-userscript-4caf50?style=flat-square)
![Business Central](https://img.shields.io/badge/Business%20Central-N24-1f6feb?style=flat-square)

## Linki

- Repozytorium: https://github.com/bsiuda/tampermonkey-bc-n24
- Instalacja / aktualizacja: https://raw.githubusercontent.com/bsiuda/tampermonkey-bc-n24/main/BC_N24_RowHighlight.user.js

## Co robi skrypt

Skrypt pomaga w codziennej pracy w Business Central:
- na dwóch wskazanych obszarach Power BI dodaje dolny przycisk przełączający między nimi i kolejkę odświeżania elementów,
- funkcje Business Central i HRnest uruchamia tylko na `businesscentral.dynamics.com` i `app.hrnest.io`; na dokladnych stronach administracyjnych Atlassian dodaje czerwony przycisk nawigacyjny miedzy gosciami Confluence a uzytkownikami organizacji; na `visualstudio.com` (takze subdomenach) i `dev.azure.com` pokazuje przyciski szybkich akcji Azure DevOps,
- w Azure DevOps przycisk `Wyślij wycenę` tworzy wiadomość w Outlooku z opisem wyceny, kwotą z pola `Budget amount` (z separatorem tysięcy, a gdy pole jest niedostępne — `XXX`) i linkami do elementu ADO oraz opcjonalnej strony Confluence; kopiuje wersję HTML i tekstową do schowka, a także dodaje komentarz `Wysłano wycenę.` w sekcji Discussion i zapisuje go skrótem Ctrl+S,
- w Azure DevOps przycisk `Wyślij ankietę planowania` tworzy wiadomość Outlook z tematem zawierającym ID, kod projektu i tytuł oraz dodaje komentarz `Wysłano ankietę planowania.` w sekcji Discussion, zapisując go skrótem Ctrl+S,
- w Azure DevOps przyciski `Pokaż Project Task w BC` i `Otwórz JPL` otwierają odpowiednio Project Task (`50100`) z filtrem Billable Issue ID oraz Job Planning Lines (`1007`) z filtrem na numer zadania projektu,
- w Azure DevOps przycisk `Dodaj subtask` używa rozwijanego `Add link` w sekcji `Related Work`, otwiera `New item`, po 5 sekundach ustawia `Link type: Child` i `Work Item Type: N24 Task`; tytuł pozostaje do uzupełnienia i zapis wymaga kliknięcia `Add link`,
- podmienia wybrane etykiety pol,
- koloruje daty księgowania i dokumentu w calym Business Central oraz zmienia opis daty księgowania na `Data księgowania (ostatni dzień msc)`; pozostale wskazane pola i wiersze koloruje na stronach `88`, `1001` i `50100` oraz w rozpoznanym po naglowkach widoku Dziennika projektow,
- oznacza wiersze wedlug typu budzetu,
- zaznacza wiersze z brakami w wymaganych polach `W_*`,
- na stronach `88` i `1001` pokazuje ikonke z lista brakujacych wymiarow,
- na stronie `Kartoteka projektu` wiersze z brakujacymi wymiarami sa czerwone, z biala pogrubiona czcionka i ikona,
- w Kartotece projektu koloruje wiersze tylko dla typu zadania projektu `Posting` lub `Księgowalne`,
- na Kartotece projektu przycisk `Ukryj sekcje` / `Pokaż sekcje` dynamicznie ukrywa lub pokazuje sekcje dodatkowe, pozostawiajac `Zadania` widoczne,
- na Kartotece projektu przycisk `Maksymalizuj zadania` / `Przywróć zadania` rozciąga listę zadań od pierwszej sekcji nad nią, przykrywając zwinięte karty, ale pozostawiając menu Kartoteki i menu zadań widoczne; widok można też przywrócić klawiszem `Esc`,
- w oknie `Wiersze planowania projektu` nie stosuje oznaczen dotyczacych brakujacych wymiarow,
- w Dzienniku projektow pokazuje czerwony wiersz z biala, pogrubiona czcionka i ikona `!`, gdy `Quantity` jest wieksze niz `6`,
- w Dzienniku projektow po 2 sekundach automatycznie klika `Nie` w komunikacie o zapisach dluzszych niz `8h`; opcje mozna wylaczyc polem wyboru w komunikacie, a wybor jest zapamietywany w przegladarce,
- pogrubia wiersze typu `Suma` / `Total`.

## Szybka instalacja

1. Zainstaluj rozszerzenie Tampermonkey w przegladarce.
2. Otworz link:
   https://raw.githubusercontent.com/bsiuda/tampermonkey-bc-n24/main/BC_N24_RowHighlight.user.js
3. Tampermonkey wykryje skrypt automatycznie.
4. Kliknij `Install`.
5. Odswiez Business Central.

## Krotka instrukcja dla zespolu

Tekst do wyslania dalej:

> Zainstaluj Tampermonkey w przegladarce, potem otworz link:
> https://raw.githubusercontent.com/bsiuda/tampermonkey-bc-n24/main/BC_N24_RowHighlight.user.js
> Tampermonkey sam wykryje skrypt. Kliknij `Install`, a potem odswiez Business Central.
> Kolejne aktualizacje beda pobierane z tego samego linku.

## Jak aktualizowac skrypt

Skrypt ma ustawione metadane:
- `@downloadURL`
- `@updateURL`
- `@version`

Dzieki temu Tampermonkey moze wykrywac nowe wersje.

Gdy opublikujesz zmiany:
1. podnies `@version` w pliku `.user.js`,
2. wypchnij zmiany do repo,
3. w Tampermonkey uruchom `Check for userscript updates` albo poczekaj na automatyczne sprawdzenie.

## Workflow dla edycji

Lokalny folder repo:
`tampermonkey-bc-n24`

Najprostszy workflow po zmianie skryptu w katalogu roboczym:

```powershell
Copy-Item '.\BC_N24_RowHighlight.user.js' '.\tampermonkey-bc-n24\BC_N24_RowHighlight.user.js' -Force
Push-Location '.\tampermonkey-bc-n24'
git add .
git commit -m "Update userscript"
git push
Pop-Location
```

## Udostepnianie zespolowi

- repo jest publiczne,
- link `raw.githubusercontent.com` dziala bez logowania,
- wszyscy powinni instalowac skrypt z jednego centralnego URL, a nie z lokalnego pliku.

## Changelog

### 1.6.0

- na zgłoszeniach Jira na `*.atlassian.net` dodano przyciski wyceny, ankiety planowania, Project Task w BC i JPL; akcje używają klucza zgłoszenia Jira.

### 1.5.9

- w aplikacji Jira na `*.atlassian.net` usuwa nadmiarowe białe znaki przed kodem projektu.

### 1.5.8

- przycisk `Wyślij wycenę` pobiera kwotę z pola `Budget amount` i formatuje separator tysięcy w mailu oraz schowku.

### 1.5.7

- poprawiono link do Project Task w Business Central i dodano przycisk `Otwórz JPL`,
- przyciski do Business Central wyróżniono kolorami logo Dynamics 365 Business Central.

### 1.5.6

- poprawiono wybór rozwijanego `Add link` w sekcji `Related Work`, zamiast przycisku w `Development`.

### 1.5.5

- dodano przycisk `Dodaj subtask`, który przygotowuje formularz powiązanego zadania podrzędnego w Azure DevOps.

### 1.5.4

- poprawiono kodowanie spacji w linku do Project Task w Business Central.

### 1.5.3

- przyciski wyceny i ankiety planowania dodają odpowiedni komentarz w sekcji Discussion elementu ADO i zapisują zmiany skrótem Ctrl+S.

### 1.5.1

- poprawiono kodowanie spacji w linkach do tworzenia wiadomości Outlook.

### 1.5.0

- dodano trzy przyciski szybkich akcji na stronach `visualstudio.com` i `dev.azure.com`,
- dodano tworzenie wiadomości Outlook dla wyceny i ankiety planowania oraz link do Project Task w Business Central,
- dodano testy offline dla dopasowania hostów, tras ADO, treści wiadomości, odmowy schowka i kodowania filtra BC.

### 1.1.0

- dodano `@description`,
- uporzadkowano instrukcje instalacji,
- przygotowano repo pod branch `main`,
- ujednolicono linki aktualizacji.

### 1.0.0

- pierwsza publikacja skryptu,
- kolorowanie wierszy i pol,
- obsluga brakow w polach `W_*`,
- pogrubienie wierszy `Suma` / `Total`.

## mBank — kolory i ikony transakcji

Dodatkowy skrypt `mBank_RowHighlight.user.js`, wersja **1.3.2**, działa na podstronach `https://online.mbank.pl/*`.

[Zainstaluj skrypt mBank](https://raw.githubusercontent.com/bsiuda/tampermonkey-bc-n24/main/mBank_RowHighlight.user.js)

Po wejściu do `/futurepaymentsnew` ustawia dzień daty końcowej filtra na **13**, zachowując miesiąc i rok odczytane z pola. Wykonuje jedną automatyczną zmianę na wejście, a następnie pozwala edytować datę ręcznie.

W tabelach rozpoznaje kolumny „Opis” i „Typ transakcji” po nagłówkach:

| Warunek | Kolor i ikona |
| --- | --- |
| Opis zawiera KCZ, IKZE, darowizna lub XTB | Zielony, wykres wzrostu |
| Opis zawiera Spłata pożyczki lub Santander Leasing | Czerwony, karta — raty / kredyty / leasing |
| Typ transakcji zawiera Subskrypcja | Pomarańczowy, cykliczne strzałki |
| Opis zawiera Tauron lub Spółka Wodociągowa | Niebieski, rachunek |

Dopasowanie pomija wielkość liter, polskie znaki i nadmiarowe odstępy. Przy zbiegu reguł obowiązuje kolejność: czerwony, niebieski, pomarańczowy, zielony. Ikony pokazują nazwę kategorii po najechaniu; oznaczenia są aktualizowane po zmianach zawartości listy.

### Instalacja i aktualizacje skryptu mBank

1. Otwórz powyższy link z włączonym Tampermonkey i zainstaluj skrypt.
2. Jeżeli korzystasz z wcześniejszej kopii wklejanej ręcznie, zastąp ją tą wersją i pozostaw włączoną jedną kopię.
3. Odśwież stronę mBanku.

Metadane `@downloadURL` i `@updateURL` wskazują plik w tym repozytorium. Przy kolejnych wydaniach zwiększ `@version`.

Skrypt nie zawiera przykładowych danych transakcji ani zewnętrznych bibliotek. Ikony SVG są zapisane w kodzie. Składnię i wygląd ikon sprawdzono lokalnie; nie zweryfikowano działania w zalogowanym mBanku ani list o innej strukturze HTML.
