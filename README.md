# Barcode Scanner Agent για Windows

<p align="center">
  <strong>Ένας ελαφρύς Node.js Agent που λαμβάνει barcodes και ανοίγει αυτόματα την κατάλληλη σελίδα στο default browser.</strong>
</p>

<p align="center">
  Windows · Node.js · Express · Server-Sent Events · Vanilla JavaScript
</p>

> **Στόχος:** Όταν σκανάρεις έναν κωδικό, το πρόγραμμα δημιουργεί αυτόματα τη διεύθυνση:
>
> ```text
> https://doyourplan.com/index.php?aadeq=ENCODED_BARCODE_VALUE
> ```
>
> Η τιμή του barcode γίνεται σωστά URL-encoded, ώστε να παραμένει ακέραια στο `$_GET['aadeq']` του PHP/OpenCart.

## Περιεχόμενα

- [Τι κάνει](#τι-κάνει)
- [Απαιτήσεις](#απαιτήσεις)
- [Εγκατάσταση](#εγκατάσταση)
- [Εκτέλεση](#εκτέλεση)
- [Χρήση](#χρήση)
- [Ρύθμιση προορισμού](#ρύθμιση-προορισμού)
- [Αυτόματη εκκίνηση στα Windows](#αυτόματη-εκκίνηση-στα-windows)
- [Τρόποι λειτουργίας](#τρόποι-λειτουργίας)
- [Περιορισμοί HID scanners](#περιορισμοί-hid-scanners)
- [Logging και αντιμετώπιση προβλημάτων](#logging-και-αντιμετώπιση-προβλημάτων)
- [API](#api)

## Τι κάνει

Ο Barcode Scanner Agent τρέχει ως τοπική υπηρεσία Windows και μπορεί να λάβει scans ανεξάρτητα από το ενεργό παράθυρο.

Το πρόγραμμα:

- λειτουργεί με USB Virtual COM / Serial scanners·
- μπορεί να διαβάζει απλούς USB HID scanners σαν πληκτρολόγιο·
- προσφέρει simulation μέσω F9 ή του web UI·
- αποθηκεύει τις ρυθμίσεις χωρίς επανεκκίνηση·
- εμφανίζει την κατάσταση, το τελευταίο barcode και ιστορικό 50 scans·
- αποτρέπει διπλές εναρκτήριες αναγνώσεις μέσα σε μικρό χρονικό διάστημα·
- αποστέλλει δεδομένα σε πραγματικό χρόνο μέσω Server-Sent Events·
- ανοίγει τον Windows default browser σε κάθε εγκυρο scan·
- καταγράφει συμβάντα και σφάλματα στο `logs/agent.log`.

Το Express server είναι προσβάσιμο **μόνο από τοπικό υπολογιστή** στη διεύθυνση:

```text
http://127.0.0.1:3010
```

## Απαιτήσεις

Πριν από την εγκατάσταση χρειάζεσαι:

1. **Windows 10 ή Windows 11**
2. **Node.js 16.17 ή νεότερο**
3. Ένα barcode scanner ή απλά μόνο το UI για simulation
4. Πρόσβαση σε Internet, όταν θέλεις να ανοίγει πραγματική εξωτερική URL

### Εγκατάσταση Node.js

1. Επίλεξε **Node.js LTS** από την επίσημη ιστοσελίδα: <https://nodejs.org>
2. Κατέβασε τον Windows Installer.
3. Ακολουθησε τον οδηγό εγκατάστασης.
4. Επανεκκίνησε το PowerShell ή το VS Code.
5. Επαλήθευσε:

```powershell
node --version
npm --version
```

Για serialport μπορεί να χρειαστείς το Visual Studio C++ Build Tools μόνο εάν το αντίστοιχο native package δεν έχει διαθέσιμο compiled binary για την έκδοση Node.js που χρησιμοποιείς.

## Εγκατάσταση

### 1. Κατέβασμα από GitHub

```powershell
git clone https://github.com/ΤΟ_USERNAME/ΤΟ_REPOSITORY.git
cd ΤΟ_REPOSITORY
```

Με εναλλακτική, πάτησε στο GitHub **Code → Download ZIP**, κάνε extract το αρχείο και άνοιξε τον τελικό φάκελο.

### 2. Εγκατάσταση φακέλων

Για παράδειγμα, αν θέλεις να βρίσκεται μέσα στους χρήστες του υπολογιστή:

```text
C:\BarcodeScanner\barcode-scanner-agent
```

Από το PowerShell μπες μέσα στον φάκελο:

```powershell
cd C:\BarcodeScanner\barcode-scanner-agent
```

Ή κατευθείαν στο VS Code:

```text
File → Open Folder → επίλεξε τον φάκελο barcode-scanner-agent
```

### 3. Εγκατάσταση εξαρτήσεων

```powershell
npm install
```

Εγκαθιστά μόνο Express και SerialPort. Δεν απαιτείται Electron, Docker ή database.

## Εκτέλεση

### Απλή εκτέλεση

```powershell
npm start
```

Μετά άνοιξε τον browser στο:

```text
http://127.0.0.1:3010
```

Για να σταματήσει το πρόγραμμα, πάτησε `Ctrl+C` στο terminal.

### Εκτέλεση χωρίς εμφανή παράθυρο τερματικού

```powershell
wscript scripts\start-hidden.vbs
```

Κλείσε το terminal ή το VS Code· η υπηρεσία θα συνεχίσει να εκτελείται στο background εφόσον η διεργασία Node.js δεν τερματίστηκε.

Για να επανεκκινήσεις το server, τερμάτισε τη παλιά διεργασία Node.js και εκτέλεσε ξανά το παραπάνω script.

### Επανεκκίνηση με restart των Windows

Μετά την πρώτη εγκατάσταση:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-autostart.ps1
```

Η εντολή δημιουργεί shortcut στον τρέχοντα χρήστη στα Windows Startup. Το πρόγραμμα θα εκκινεί αυτόματα μετά τη σύνδεση του χρήστη στα Windows.

Για απενεργοποίηση:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\uninstall-autostart.ps1
```

> Πριν ενεργοποιήσεις το Startup, χρησιμοποίησε μία φορά το `npm install` και επιβεβαίωσε ότι το `npm start` λειτουργεί.

## Χρήση

1. Άνοιξε <http://127.0.0.1:3010>
2. Επίλεξε mode
3. Ρύθμισε COM port, baud rate, prefix ή suffix όπου χρειάζεται
4. Πάτησε **Save settings**
5. Πάτησε **Start Scanner**
6. Σκανάρε

Με κάθε εγκυρο scan εμφανίζεται:

- το τελευταίο barcode·
- το mode προέλευσης·
- η ώρα ανάγνωσης·
- το ιστορικό των τελευταίων scans·
- η κατάσταση σύνδεσης.

Η σελίδα ενημερώνεται σε πραγματικό χρόνο μέσω SSE.

## Ρύθμιση προορισμού

Η τρέχουσα προεπιλεγμένη διεύθυνση είναι:

```text
https://doyourplan.com/index.php?aadeq=VALUE
```

Το `VALUE` αντικαθίσταται αυτόματα από την encoded τιμή του barcode:

```text
encodeURIComponent(barcode)
```

Έτσι χαρακτήρες όπως `/`, `+`, `%`, `=` και `&` παραμένουν εντός του ενός parameter `aadeq` και δεν σπάνε τη διεύθυνση.

Ο PHP server μπορεί να διαβάσει την τιμή με:

```php
$aadeq = $_GET['aadeq'] ?? '';
```

Με `VALUE` στο template γίνεται αντικατάσταση στο κείμενο της URL. Αν γράψεις απευθείας URL με το parameter `aadeq` και χωρίς `VALUE`, το πρόγραμμα θα ενημερώσει αυτόματα την υπάρχουσα τιμή.

Η ρύθμιση αποθηκεύεται στο:

```text
config.json
```

Οι αλλαγές εφαρμόζονται κανονικά χωρίς να απαιτείται επανεκκίνηση του server. Αν άλλαξε το mode ή το COM port, πατήστε **Start Scanner** ξανά.

## Τρόποι λειτουργίας

### Serial / Virtual COM

Χρησιμοποίησε αυτό το mode για scanner που παρουσιάζεται στα Windows ως COM port.

1. Επίλεξε **Serial**
2. Επίλεξε το COM port
3. Όρισε το σωστό baud rate
4. Ρύθμισε prefix/suffix αν το scanner χρησιμοποιεί τέτοια δεδομένα
5. Πάτησε **Start Scanner**

Τα διαθέσιμα COM ports εμφανίζονται από την συσκευή Windows και μπορούν να εμφανιστούν στο dropdown.

### HID / USB πληκτρολόγιο

Χρησιμοποίησε αυτό το mode για απλούς USB scanners που στέλνουν χαρακτήρες σαν πληκτρολόγιο.

- Με κενό prefix, η captura ξεκινά όταν αρχίσουν χαρακτήρες και τελειώνει με Enter ή suffix.
- Με prefix, η captura ξεκινά μόνο όταν ανιχνευθεί το ορισμένο prefix.
- Το suffix μπορεί να είναι `ENTER` ή custom πλήκτρο κειμένου.

Η αναγνώριση υλοποιείται μέσω local Windows keyboard hook. Δεν λειτουργεί πάντα σε elevated/administrator εφαρμογές, UAC, protected desktop ή απομακρυσμένες συνεδρίες.

> Δεν εγγυάται πλήρη καταστολή της πληκτρολόγισης στην ενεργή εφαρμογή. Ένα scanner με Virtual COM port ή vendor HID API είναι πιο αξιόπιστο για production περιβάλλον.

### Simulation

Υπάρχουν δύο τρόποι:

#### Μέσω UI

1. Επίλεξε **Simulation**
2. Πάτησε **Start Scanner**
3. Γράψε το barcode στο πεδίο
4. Πάτησε **Simulate Scan** ή Enter

#### Μέσω πληκτρολογίου

1. Πάτησε `F9`
2. Πληκτρολόγησε ή κάνε paste το barcode
3. Πάτησε Enter

Ο τρόπος `F9 → barcode → Enter` είναι χρήσιμος για δοκιμές και χειροκίνητη αναπαραγωγή ενός scanner.

## Περιορισμοί HID scanners

Τα απλά USB HID barcode scanners παρουσιάζονται στα Windows ως πληκτρολόγιο. Επομένως:

- ο χαρακτήρας μπορεί να πληκτρολογηθεί σύντομα στην ενεργή εφαρμογή·
- η καταστολή όλων των πλήκτρων δεν είναι εγγυημένη σε protected ή elevated windows·
- οι διαφορετικές keyboard layouts μπορεί να αλλάξουν χαρακτήρες·
- scanners που στέλνουν Unicode, TAB ή πλήρες prefix/suffix μπορεί να χρειάζονται ειδική προσαρμογή.

Για μέγιστη αξιοπιστία:

- προτιμήστε Virtual COM mode·
- ρυθμίστε prefix/suffix στο scanner·
- αποφύγετε τα «τυφλά» global shortcuts σε σημαντικές εφαρμογές·
- δοκιμάστε πρώτα στο σημείο εργασίας και όχι μόνο στο παράθυρο του agent.

## Logging και αντιμετώπιση προβλημάτων

### Logs

Τα log βρίσκονται στο:

```text
logs\agent.log
```

Καταγράφουν:

- start και stop·
- αποδεκτές και διπλές αναγνώσεις·
- ανοιγμα destination URL·
- serial/HID σφάλματα·
- πλήθος και timestamp εκάστου scan.

### Ο server δεν ανοίγει

Έλεγξε ότι δεν χρησιμοποιείται ήδη η θύρα 3010:

```powershell
Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 3010 -State Listen
```

Στη συνέχεια επανεκκίνησε:

```powershell
npm start
```

### Δεν εμφανίζεται COM port

- Ελέγξε το USB σύνδεση.
- Επανεκκίνησε τον scanner.
- Άνοιξε Windows **Device Manager**.
- Βρες το COM port κάτω από **Ports (COM & LPT)**.
- Επανέλαβε **Save settings** και **Start Scanner**.

### Το barcode δεν ανοίγει σωστή σελίδα

1. Επαλήθευσε ότι το template περιέχει `VALUE` ή σωστό `aadeq` parameter.
2. Ελέγξε το `logs/agent.log` για το τελικό URL.
3. Δοκιμάστε πρώτα με **Simulation**.
4. Επαλήθευσε ότι η PHP/OpenCart σελίδα διαβάζει `$_GET['aadeq']`.

## API

Το πρόγραμμα προσφέρει τοπικά endpoints:

| Μέθοδος | Endpoint | Περιγραφή |
|---|---|---|
| GET | `/api/status` | Τρέχουσα κατάσταση και ρυθμίσεις |
| GET | `/api/config` | Επιστροφή config |
| PUT | `/api/config` | Hot update ρυθμίσεων |
| GET | `/api/ports` | Αναζήτηση COM ports |
| POST | `/api/start` | Εκκίνηση scanner |
| POST | `/api/stop` | Διακοπή scanner |
| POST | `/api/simulate` | Χειροκίνητη αναπαραγωγή scan |
| GET | `/api/events` | Server-Sent Events stream |

## Δομή έργου

```text
barcode_scanner/
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── scripts/
│   ├── start-hidden.vbs
│   ├── install-autostart.ps1
│   ├── uninstall-autostart.ps1
│   └── keyhook.ps1
├── src/
│   ├── barcodeAgent.js
│   ├── server.js
│   ├── modes/
│   │   ├── serial.js
│   │   ├── hid.js
│   │   └── simulation.js
│   └── utils/
│       ├── globalKeyboard.js
│       └── logger.js
├── config.json
├── package.json
└── README.md
```

## GitHub deployment

```powershell
git add .
git commit -m "Initial Barcode Scanner Agent"
git branch -M main
git remote add origin https://github.com/ΤΟ_USERNAME/ΤΟ_REPOSITORY.git
git push -u origin main
```

Πριν το push συνιστάται να περιλαμβάνει το `.gitignore` τουλάχιστον:

```text
node_modules/
logs/
*.log
.DS_Store
```

Το `node_modules` δεν πρέπει να ανεβαίνει στο GitHub. Μετά το clone, ο χρήστης εκτελεί `npm install` στον τοπικό υπολογιστή.
