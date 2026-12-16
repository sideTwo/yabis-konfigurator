<?php
// Artikel bearbeiten oder neu anlegen
declare(strict_types=1);
require __DIR__ . '/lib.php';
$benutzer = login_pflicht();

$id = (string)($_GET['id'] ?? '');
$a = null;
if ($id !== '') {
    $q = db()->prepare('SELECT * FROM artikel WHERE id = ?');
    $q->execute([$id]);
    $a = $q->fetch() ?: null;
    $q->closeCursor();
    if (!$a) { http_response_code(404); kopf('Nicht gefunden', $benutzer); echo '<p>Diesen Artikel gibt es nicht. <a href="index.php">Zur Liste</a></p>'; fuss(); exit; }
}
$neu = $a === null;
$fehler = '';
$werte = $a ?? ['name' => '', 'art' => 'Fliesen', 'oberflaeche' => '', 'beschreibung' => '', 'formate' => '', 'preis_cent' => null,
                'waehrung' => 'EUR', 'sichtbar' => 1, 'foto' => '', 'ki_bild' => '', 'intern_hersteller' => '', 'preis_datum' => '', 'preis_format' => '', 'verfuegbarkeit' => 'anfrage', 'lieferzeit' => '', 'einheit' => 'm2'];

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    token_pruefen();
    try {
        $name = trim((string)($_POST['name'] ?? ''));
        if ($name === '' || mb_strlen($name) > 120) { throw new InvalidArgumentException('Bitte einen Namen eingeben (höchstens 120 Zeichen).'); }
        $art = art_aus_eingabe((string)($_POST['art'] ?? ''), trim((string)($_POST['art_neu'] ?? '')));
        $einheit = (string)($_POST['einheit'] ?? 'm2');
        if (!array_key_exists($einheit, EINHEITEN)) { $einheit = 'm2'; }
        $oberflaeche = (string)($_POST['oberflaeche'] ?? '');
        if (!in_array($oberflaeche, OBERFLAECHEN, true) && $oberflaeche !== ($a['oberflaeche'] ?? null)) { throw new InvalidArgumentException('Bitte eine Oberfläche auswählen.'); }
        $formate = [];
        foreach ((array)($_POST['formate'] ?? []) as $f) { if (in_array($f, formate_alle(), true)) { $formate[] = $f; } }
        $weitere = trim((string)($_POST['weitere_formate'] ?? ''));
        foreach (preg_split('~[;,\s]+~', mb_strtolower(str_replace(['×', ' x '], 'x', $weitere))) ?: [] as $f) {
            if ($f === '') { continue; }
            if (!preg_match('~^(\d{2,3})x(\d{2,3})$~', $f)) { throw new InvalidArgumentException("„{$f}“ ist kein Format. Bitte so schreiben: 30x60."); }
            $formate[] = $f;
        }
        $formate = array_values(array_unique($formate));
        $preis = preis_aus_eingabe((string)($_POST['preis'] ?? ''));
        $preisformat = preg_replace('~\s+~', '', str_replace('×', 'x', mb_strtolower((string)($_POST['preis_format'] ?? $werte['preis_format']))));
        if ($preis === null) { $preisformat = ''; }
        if ($preisformat !== '' && !in_array($preisformat, $formate, true)) {
            throw new InvalidArgumentException('Das Preisformat muss eines der angegebenen Artikelformate sein, z. B. 100x100.');
        }
        $beschreibung = trim(str_replace("\r", '', (string)($_POST['beschreibung'] ?? '')));
        if (mb_strlen($beschreibung) > 2000) { throw new InvalidArgumentException('Die Beschreibung ist länger als 2000 Zeichen.'); }
        $sichtbar = isset($_POST['sichtbar']) ? 1 : 0;
        [$verfuegbarkeit, $lieferzeit] = verfuegbarkeit_aus_eingabe((string)($_POST['verfuegbarkeit'] ?? ''), (string)($_POST['lieferzeit'] ?? ''));
        $hersteller = mb_substr(trim((string)($_POST['intern_hersteller'] ?? '')), 0, 120);

        $zielId = $neu ? neue_id($name) : $id;
        $foto = $werte['foto'];
        if (($_FILES['foto']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) { $foto = bild_speichern($_FILES['foto'], $zielId); }

        $preisGeaendert = $neu || $preis !== ($a['preis_cent'] === null ? null : (int)$a['preis_cent']) || $preisformat !== $werte['preis_format'];
        $daten = [
            'name' => $name, 'art' => $art, 'oberflaeche' => $oberflaeche, 'beschreibung' => $beschreibung, 'formate' => implode(';', $formate),
            'preis_format' => $preisformat, 'einheit' => $einheit,
            'preis_cent' => $preis, 'waehrung' => $preisGeaendert && $preis !== null ? 'EUR' : $werte['waehrung'],
            'preis_datum' => $preisGeaendert ? date('d.m.Y') : $werte['preis_datum'],
            'sichtbar' => $sichtbar, 'foto' => $foto, 'intern_hersteller' => $hersteller,
            'verfuegbarkeit' => $verfuegbarkeit, 'lieferzeit' => $lieferzeit,
            'geaendert_am' => jetzt(), 'geaendert_von' => $benutzer,
        ];

        $aenderungen = [];
        if (!$neu && (($a['verfuegbarkeit'] ?? '') !== $verfuegbarkeit || ($a['lieferzeit'] ?? '') !== $lieferzeit)) {
            $aenderungen[] = 'Verfügbarkeit: ' . verfuegbarkeit_text((string)$a['verfuegbarkeit'], (string)$a['lieferzeit']) . ' → ' . verfuegbarkeit_text($verfuegbarkeit, $lieferzeit);
        }
        foreach (['name' => 'Name', 'art' => 'Art', 'oberflaeche' => 'Oberfläche', 'formate' => 'Formate', 'preis_cent' => 'Preis', 'preis_format' => 'Preisformat', 'einheit' => 'Preis pro', 'sichtbar' => 'Sichtbar', 'foto' => 'Foto', 'beschreibung' => 'Beschreibung'] as $k => $label) {
            $alt = $k === 'einheit' ? (($a[$k] ?? '') ?: 'm2') : ($a[$k] ?? null); $neuWert = $daten[$k];
            if ((string)$alt !== (string)$neuWert) {
                $aenderungen[] = $k === 'preis_cent' ? 'Preis: ' . ($alt === null ? 'auf Anfrage' : preis_anzeige((int)$alt)) . ' → ' . ($neuWert === null ? 'auf Anfrage' : preis_anzeige($neuWert))
                    : ($k === 'beschreibung' ? 'Beschreibung geändert' : "$label: " . ($k === 'sichtbar' ? ($alt ? 'ja' : 'nein') . ' → ' . ($neuWert ? 'ja' : 'nein') : "$alt → $neuWert"));
            }
        }

        sicherung();
        if ($neu) {
            $max = (int)db()->query('SELECT COALESCE(MAX(sortierung), 0) FROM artikel')->fetchColumn();
            db()->prepare('INSERT INTO artikel (id, name, art, oberflaeche, beschreibung, formate, preis_cent, preis_format, einheit, waehrung, preis_datum, sichtbar, sortierung, foto, intern_hersteller, verfuegbarkeit, lieferzeit, quelle, geaendert_am, geaendert_von)
                VALUES (:id, :name, :art, :oberflaeche, :beschreibung, :formate, :preis_cent, :preis_format, :einheit, :waehrung, :preis_datum, :sichtbar, :sortierung, :foto, :intern_hersteller, :verfuegbarkeit, :lieferzeit, \'\', :geaendert_am, :geaendert_von)')
                ->execute($daten + ['id' => $zielId, 'sortierung' => $max + 1]);
            protokoll($benutzer, $zielId, 'Artikel angelegt', $name);
        } else {
            $set = implode(', ', array_map(fn($k) => "$k = :$k", array_keys($daten)));
            db()->prepare("UPDATE artikel SET $set WHERE id = :id")->execute($daten + ['id' => $zielId]);
            protokoll($benutzer, $zielId, 'Artikel geändert', $aenderungen ? implode(' · ', $aenderungen) : 'keine Änderung');
        }
        exportieren();
        merke_meldung('ok', $neu ? "„{$name}“ ist angelegt und im Shop." : "„{$name}“ ist gespeichert. Der Shop zeigt die Änderung sofort.");
        header('Location: artikel.php?id=' . rawurlencode($zielId)); exit;
    } catch (Throwable $e) {
        // Eigene Meldungen zeigen, technische Fehler (Datenbank, Dateien) nur ins Fehlerprotokoll
        $eigene = ($e instanceof InvalidArgumentException || $e instanceof RuntimeException) && !($e instanceof PDOException);
        $fehler = $eigene ? $e->getMessage() : 'Speichern ist fehlgeschlagen. Bitte noch einmal versuchen oder Bilal Bescheid geben.';
        if (!$eigene) { error_log('Verwaltung: ' . $e->getMessage()); }
        $werte = array_merge($werte, [
            'name' => (string)($_POST['name'] ?? ''), 'art' => (string)($_POST['art'] ?? ''), 'oberflaeche' => (string)($_POST['oberflaeche'] ?? ''),
            'beschreibung' => (string)($_POST['beschreibung'] ?? ''), 'sichtbar' => isset($_POST['sichtbar']) ? 1 : 0,
            'preis_format' => (string)($_POST['preis_format'] ?? $werte['preis_format']),
            'intern_hersteller' => (string)($_POST['intern_hersteller'] ?? ''),
            'verfuegbarkeit' => (string)($_POST['verfuegbarkeit'] ?? 'anfrage'), 'lieferzeit' => (string)($_POST['lieferzeit'] ?? ''),
        ]);
        $preisEingabe = (string)($_POST['preis'] ?? '');
    }
}

$formate = array_map(fn($f) => $f[0] . 'x' . $f[1], formate_liste((string)$werte['formate']));
$weitere = implode(', ', array_diff($formate, formate_alle()));
$bild = $werte['foto'] ?: $werte['ki_bild'];
kopf($neu ? 'Neuer Artikel' : $werte['name'], $benutzer);
echo meldung();
echo '<p class="zurueck"><a href="index.php">← Alle Artikel</a></p>';
echo '<h1>' . ($neu ? 'Neuer Artikel' : h($werte['name'])) . '</h1>';
if ($fehler) { echo '<p class="meldung fehler" role="alert">' . h($fehler) . '</p>'; }
echo '<form class="artikel" method="post" enctype="multipart/form-data">' . token_feld();
echo '<div class="spalten"><div class="karte">';
echo '<label>Name<input name="name" value="' . h($werte['name']) . '" required maxlength="120"></label>';
echo '<fieldset class="verfuegbarkeit"><legend>Verfügbarkeit</legend><div class="wahl">';
foreach (VERFUEGBARKEIT as $k => [$text, $erklaerung]) {
    echo '<label class="wahl-feld wahl-' . $k . '"><input type="radio" name="verfuegbarkeit" value="' . $k . '"' . ($k === ($werte['verfuegbarkeit'] ?: 'anfrage') ? ' checked' : '') . '><span><strong>' . h($text) . '</strong>' . h($erklaerung) . '</span></label>';
}
echo '</div><label class="lieferzeit">Lieferzeit <span>optional, nur bei „Auf Bestellung“, z. B. ca. 2 Wochen</span><input name="lieferzeit" maxlength="40" value="' . h((string)$werte['lieferzeit']) . '" placeholder="ca. 2 Wochen"></label></fieldset>';
echo '<div class="zwei"><label>Sorte<select name="art">';
$arten = in_array($werte['art'], arten(), true) ? arten() : array_merge([$werte['art']], arten());
foreach ($arten as $o) { echo '<option' . ($o === $werte['art'] ? ' selected' : '') . '>' . h($o) . '</option>'; }
echo '</select></label><label>Oberfläche<select name="oberflaeche">';
$ofl = in_array($werte['oberflaeche'], OBERFLAECHEN, true) ? OBERFLAECHEN : array_merge([$werte['oberflaeche']], OBERFLAECHEN);
foreach ($ofl as $o) { echo '<option value="' . h($o) . '"' . ($o === $werte['oberflaeche'] ? ' selected' : '') . '>' . ($o === '' ? 'Keine Angabe' : h($o)) . '</option>'; }
echo '</select></label></div>';
echo '<label>Neue Sorte anlegen <span>optional, z. B. Akustikpaneele. Ersetzt die Auswahl oben und erscheint danach als eigene Kategorie im Shop.</span><input name="art_neu" maxlength="40" placeholder="z. B. Akustikpaneele"></label>';
echo '<fieldset><legend>Formate im Katalog</legend><div class="haken">';
foreach (formate_alle() as $f) { echo '<label class="haken-feld"><input type="checkbox" name="formate[]" value="' . $f . '"' . (in_array($f, $formate, true) ? ' checked' : '') . '>' . str_replace('x', ' × ', $f) . ' cm</label>'; }
echo '</div><label>Neues Format anlegen <span>optional, Breite x Länge in cm, z. B. 60x240 oder 30x60, 80x80. Steht danach bei jedem Artikel zum Anhaken bereit.</span><input name="weitere_formate" placeholder="z. B. 60x240" value="' . h($weitere) . '"></label>'
   . '<p class="hinweis">Ohne Artikelformat steht im Shop „Format auf Anfrage“. Allgemeine <a href="formatpreise.php">Formatpreise</a> gelten nur für Artikel ohne festes Preisformat.</p></fieldset>';
$preisWert = $preisEingabe ?? preis_anzeige($werte['preis_cent'] === null ? null : (int)$werte['preis_cent']);
echo '<div class="zwei"><label>Preis in Euro, inkl. MwSt. <span>leer lassen für „Preis auf Anfrage“</span><input name="preis" inputmode="decimal" value="' . h($preisWert) . '" placeholder="z. B. 39,90"></label>';
$einheitWert = array_key_exists((string)($werte['einheit'] ?? ''), EINHEITEN) ? (string)$werte['einheit'] : 'm2';
echo '<label>Preis gilt pro<select name="einheit">';
foreach (EINHEITEN as $k => $text) { echo '<option value="' . $k . '"' . ($k === $einheitWert ? ' selected' : '') . '>' . h($text) . '</option>'; }
echo '</select></label></div>';
echo '<label>Preis gilt für dieses Format <span>optional, z. B. 100x100. Andere Formate bleiben auf Anfrage.</span><input name="preis_format" value="' . h($werte['preis_format']) . '"></label>';
if ($werte['waehrung'] !== 'EUR') { echo '<p class="hinweis warnung">Im WhatsApp-Katalog stand hier eine unklare Währung. Der Shop zeigt „Preis auf Anfrage“, bis ein Preis in Euro eingetragen ist.</p>'; }
if ($werte['preis_datum']) { echo '<p class="hinweis">Preis zuletzt geändert am ' . h($werte['preis_datum']) . '.</p>'; }
echo '<label>Beschreibung<textarea name="beschreibung" rows="6" maxlength="2000">' . h($werte['beschreibung']) . '</textarea></label>';
echo '<label class="haken-feld gross"><input type="checkbox" name="sichtbar" value="1"' . ((int)$werte['sichtbar'] ? ' checked' : '') . '>Im Shop zeigen <span>Haken weg = ausgeblendet, z. B. wenn ausverkauft</span></label>';
echo '</div><div class="karte">';
echo '<p class="feldname">Foto</p>' . ($bild ? '<img class="vorschau" id="foto-vorschau" src="../' . h($bild) . '" alt="Aktuelles Foto">' : '<img class="vorschau" id="foto-vorschau" alt="" hidden>');
echo '<label class="hochladen">Neues Foto wählen<input type="file" name="foto" id="foto" accept="image/jpeg,image/png,image/webp"></label>'
   . '<p class="hinweis">Am besten ein gerades Foto der Fliese bei Tageslicht. Wird automatisch verkleinert.</p>';
echo '<label>Hersteller <span>nur intern, erscheint nie im Shop</span><input name="intern_hersteller" value="' . h($werte['intern_hersteller']) . '" maxlength="120"></label>';
if (!$neu) { echo '<p class="hinweis">Artikelnummer: ' . h($id) . ($a['geaendert_von'] ? ' · zuletzt geändert ' . h(date('d.m.Y H:i', strtotime($a['geaendert_am']))) . ' von ' . h($a['geaendert_von']) : '') . '</p>'; }
echo '</div></div><div class="speichern"><button class="knopf haupt" type="submit">' . ($neu ? 'Artikel anlegen' : 'Speichern') . '</button><a href="index.php">Abbrechen</a></div></form>';
fuss();
