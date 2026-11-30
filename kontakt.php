<?php
// Anfrage-Formular Yabis Fliesenwelt (3 Schritte, Fotos als Anhang).
// Grundlage: _vorlagen/statische-webseite/kontakt.php · Standard: Brain/04 Standards/Kontaktformular-Standard.md
// Läuft erst auf dem Hosting (ALL-INKL). Auf GitHub Pages gibt es kein PHP – die Seite bietet dann WhatsApp an.
declare(strict_types=1);

$EMPFAENGER = 'info@yabisfliesenwelt.de';
$ABSENDER   = 'website@yabisfliesenwelt.de';   // Postfach der Kundendomain im KAS anlegen – sonst SPF-Fehler/Spam
$BETREFF    = 'Neue Anfrage über die Website';
$DANKE_SEITE = 'danke.html';
$MAX_PRO_STUNDE = 5;                   // bei Spam zuerst auf 2 senken
$SPEICHER   = __DIR__ . '/.formular-tmp';
$TOKEN_PFLICHT = false;                // Formularseite heißt index.html – Token erst, wenn sie .php heißt

$MAX_DATEIEN = 5;
$MAX_BYTES   = 20 * 1024 * 1024;       // zusammen; PHP-Limits upload_max_filesize/post_max_size im KAS prüfen
$ERLAUBT = [
    'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp',
    'image/heic' => 'heic', 'image/heif' => 'heif', 'application/pdf' => 'pdf',
];

$BEREICHE = ['bad' => 'Badezimmer', 'wohnen' => 'Wohnen & Vinyl', 'kueche' => 'Küchenwand', 'balkon' => 'Balkon',
             'treppe' => 'Treppenhaus', 'eingang' => 'Außenbereich', 'mehrere' => 'Mehrere Bereiche / Materialliste'];
$KUNDE = ['private' => 'Privatkunde', 'trade' => 'Gewerbekunde'];
$MATERIAL = ['pickup' => 'Abholung in Duisburg', 'delivery' => 'Lieferung anfragen'];

// Sitzung (= Cookie) nur, wenn das Token wirklich geprüft wird. Die Datenschutzerklärung sagt: keine Cookies.
if ($TOKEN_PFLICHT) { session_start(); }
$istAjax = isset($_SERVER['HTTP_X_REQUESTED_WITH']);

function antwort(bool $ok, string $text, int $code = 200): void {
    global $istAjax, $DANKE_SEITE;
    if ($istAjax) {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'text' => $text], JSON_UNESCAPED_UNICODE);
    } elseif ($ok) { header('Location: ' . $DANKE_SEITE, true, 303); }
    else { http_response_code($code); header('Content-Type: text/plain; charset=utf-8'); echo $text; }
    exit;
}
// Erkannte Bots sehen „Erfolg“, nie eine Fehlermeldung
function stillSchlucken(): void { antwort(true, 'Wir melden uns bei Ihnen.'); }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { antwort(false, 'Methode nicht erlaubt.', 405); }
// Zu große Uploads leeren $_POST komplett
if (empty($_POST) && (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
    antwort(false, 'Die Dateien sind zu groß. Bitte weniger oder kleinere Fotos anhängen oder die Anfrage per WhatsApp senden.', 413);
}

// Zeilenumbrüche raus – sonst Mail-Header-Injection
function feld(string $n, int $max = 200): string {
    $w = $_POST[$n] ?? '';
    if (!is_string($w)) { return ''; }
    return mb_substr(trim(str_replace(["\r", "\n", "\t"], ' ', $w)), 0, $max);
}
function text(string $n, int $max): string {
    $w = $_POST[$n] ?? '';
    return is_string($w) ? mb_substr(trim(str_replace("\r", '', $w)), 0, $max) : '';
}
function wahl(string $n, array $werte): string { $w = feld($n, 40); return $werte[$w] ?? ''; }

$name      = feld('name', 100);
$firma     = feld('company', 120);
$telefon   = feld('telefon', 50);
$email     = feld('email', 150);
$rueckweg  = in_array(feld('reply', 20), ['Rückruf', 'WhatsApp', 'E-Mail'], true) ? feld('reply', 20) : '';
$bereiche  = [];
foreach ((array)($_POST['room'] ?? []) as $v) {
    if (is_string($v) && isset($BEREICHE[$v]) && !in_array($BEREICHE[$v], $bereiche, true)) { $bereiche[] = $BEREICHE[$v]; }
}
$bereich   = implode(', ', $bereiche);
$kunde     = wahl('customerType', $KUNDE);
$material  = wahl('delivery', $MATERIAL);
$termin    = feld('date', 60);
$menge     = feld('quantity', 100);
$plz       = feld('postcode', 5);
$ort       = feld('city', 100);
$adresse   = feld('address', 200);
$nachricht = text('message', 2000);
$warenkorb = text('warenkorb', 8000);
$vorhanden = [];
foreach ((array)($_POST['have'] ?? []) as $v) {
    if (is_string($v) && count($vorhanden) < 6) { $vorhanden[] = mb_substr(trim($v), 0, 60); }
}

// 1 – Honigtopf
if (feld('webseite') !== '') { stillSchlucken(); }
// 2 – Zeitprüfung
$ts = (int)($_POST['ts'] ?? 0);
if ($ts > 0 && (time() - $ts) < 3) { stillSchlucken(); }
// 3 – Sitzungstoken
if ($TOKEN_PFLICHT) {
    $token = feld('token', 64);
    if (empty($_SESSION['form_token']) || !hash_equals($_SESSION['form_token'], $token)) { stillSchlucken(); }
}
// 4 – Ratenbremse: IP nur gehasht, Löschung nach 1 Stunde
function rateLimit(string $ordner, int $max): bool {
    if (!is_dir($ordner)) {
        @mkdir($ordner, 0700, true);
        @file_put_contents($ordner . '/.htaccess', "Require all denied\n");
    }
    $datei = $ordner . '/' . hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '0') . date('YmdH')) . '.cnt';
    foreach (glob($ordner . '/*.cnt') ?: [] as $alt) {
        if (filemtime($alt) < time() - 3600) { @unlink($alt); }
    }
    $n = (int)@file_get_contents($datei);
    if ($n >= $max) { return false; }
    @file_put_contents($datei, (string)($n + 1), LOCK_EX);
    return true;
}
// 5 – Inhaltsfilter (Ein-Wort-Nachrichten bleiben erlaubt: Bereich und Auswahl geben genug Zusammenhang)
$alles = mb_strtolower($name . ' ' . $firma . ' ' . $nachricht);
if (preg_match_all('~https?://|www\.~i', $alles) > 1) { stillSchlucken(); }
if (preg_match('~\[url|<a\s+href~i', $alles)) { stillSchlucken(); }
foreach (['seo service','guest post','backlink','crypto','casino','viagra','binary option','loan offer','bitcoin'] as $w) {
    if (str_contains($alles, $w)) { stillSchlucken(); }
}

// Prüfung
$fehler = [];
if ($name === '')      $fehler[] = 'Bitte geben Sie Ihren Namen an.';
if ($nachricht === '') $fehler[] = 'Bitte schreiben Sie kurz, was Sie vorhaben.';
if ($email === '' && $telefon === '') $fehler[] = 'Bitte hinterlassen Sie Telefon oder E-Mail.';
if ($rueckweg === 'E-Mail' && $email === '') $fehler[] = 'Für eine Antwort per E-Mail brauchen wir Ihre E-Mail-Adresse.';
if ($rueckweg !== 'E-Mail' && $rueckweg !== '' && $telefon === '') $fehler[] = 'Für Rückruf oder WhatsApp brauchen wir Ihre Telefonnummer.';
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $fehler[] = 'Die E-Mail-Adresse sieht nicht richtig aus.';
if ($material === 'Lieferung anfragen' && (!preg_match('~^\d{5}$~', $plz) || $ort === '')) $fehler[] = 'Bitte Liefer-PLZ und Lieferort angeben.';

// Anhänge prüfen
$anhaenge = [];
$dateien = $_FILES['fotos'] ?? null;
if (is_array($dateien) && is_array($dateien['name'] ?? null)) {
    $summe = 0;
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    foreach ($dateien['name'] as $i => $original) {
        $err = (int)($dateien['error'][$i] ?? UPLOAD_ERR_NO_FILE);
        if ($err === UPLOAD_ERR_NO_FILE) { continue; }
        if ($err === UPLOAD_ERR_INI_SIZE || $err === UPLOAD_ERR_FORM_SIZE) { $fehler[] = 'Eine Datei ist zu groß.'; break; }
        if ($err !== UPLOAD_ERR_OK || !is_uploaded_file($dateien['tmp_name'][$i])) { $fehler[] = 'Eine Datei konnte nicht hochgeladen werden.'; break; }
        if (count($anhaenge) >= $MAX_DATEIEN) { $fehler[] = "Bitte höchstens $MAX_DATEIEN Dateien anhängen."; break; }
        $mime = (string)$finfo->file($dateien['tmp_name'][$i]);
        if (!isset($ERLAUBT[$mime])) { $fehler[] = 'Bitte nur Fotos (JPG, PNG, WebP, HEIC) oder PDF anhängen.'; break; }
        $summe += (int)$dateien['size'][$i];
        if ($summe > $MAX_BYTES) { $fehler[] = 'Die Dateien sind zusammen größer als 20 MB.'; break; }
        $basis = preg_replace('~[^A-Za-z0-9_-]+~', '-', pathinfo((string)$original, PATHINFO_FILENAME)) ?: 'datei';
        $anhaenge[] = ['name' => mb_substr(trim($basis, '-'), 0, 60) . '.' . $ERLAUBT[$mime], 'mime' => $mime, 'pfad' => $dateien['tmp_name'][$i]];
    }
}
if ($fehler) { antwort(false, implode(' ', array_unique($fehler)), 422); }

if (!rateLimit($SPEICHER, $MAX_PRO_STUNDE)) {
    antwort(false, 'Es wurden bereits mehrere Anfragen gesendet. Bitte später erneut versuchen oder anrufen: +49 178 678 77 24.', 429);
}

// Mailtext
$zeilen = [
    'Ich plane als' => $kunde, 'Bereich' => $bereich, 'Name' => $name, 'Firma' => $firma,
    'Telefon' => $telefon, 'E-Mail' => $email, 'Rückmeldung' => $rueckweg,
    'Wann' => $termin, 'Menge' => $menge, 'Vorhanden' => implode(', ', $vorhanden), 'Material' => $material,
    'Lieferort' => trim($plz . ' ' . $ort . ($adresse !== '' ? ' · ' . $adresse : '')),
    'Anhänge' => $anhaenge ? count($anhaenge) . ' Datei(en)' : '',
];
$gesendet = date('d.m.Y \u\m H:i') . ' Uhr';
$text = "Neue Anfrage über die Website\n" . str_repeat('-', 40) . "\n\n";
foreach ($zeilen as $k => $v) { if ($v !== '') { $text .= str_pad($k . ':', 15) . $v . "\n"; } }
$text .= "\nWas der Kunde vorhat:\n" . $nachricht . "\n";
if ($warenkorb !== '') { $text .= "\nAus dem Anfragekorb:\n" . $warenkorb . "\n"; }
$text .= "\n" . str_repeat('-', 40) . "\nUnverbindliche Anfrage, keine Bestellung.\nGesendet am $gesendet\n";

// HTML-Fassung im Stil der Website (Tabellen und Inline-Stile, damit auch Outlook sie richtig zeigt)
$h = fn(string $s): string => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
$schrift = "font-family:Archivo,'Segoe UI',Arial,Helvetica,sans-serif";
$ziffern = preg_replace('~\D+~', '', $telefon);
$wa = str_starts_with($ziffern, '00') ? substr($ziffern, 2) : (str_starts_with($ziffern, '0') ? '49' . substr($ziffern, 1) : $ziffern);
$knopf = function (string $href, string $label, bool $haupt) use ($h, $schrift): string {
    $stil = $haupt ? 'background:#70452f;color:#faf2e9;border:1px solid #70452f' : 'background:#fffaf4;color:#3d281b;border:1px solid #bfa28c';
    return '<a href="' . $h($href) . '" style="display:inline-block;margin:0 6px 8px 0;padding:11px 18px;border-radius:999px;'
         . $stil . ';' . $schrift . ';font-size:15px;font-weight:700;text-decoration:none;white-space:nowrap">' . $h($label) . '</a> ';
};
$knoepfe = '';
if (strlen($ziffern) >= 6) {
    $knoepfe .= $knopf('tel:+' . $wa, 'Anrufen ' . $telefon, $rueckweg === 'Rückruf' || $rueckweg === '');
    $knoepfe .= $knopf('https://wa.me/' . $wa, 'WhatsApp', $rueckweg === 'WhatsApp');
}
if ($email !== '') {
    $knoepfe .= $knopf('mailto:' . $email . '?subject=' . rawurlencode('Ihre Anfrage bei Yabi’s Fliesenwelt'), 'Per E-Mail antworten', $rueckweg === 'E-Mail');
}
$zeile = fn(string $k, string $v): string => $v === '' ? '' : '<tr><td style="padding:9px 14px 9px 0;border-top:1px solid #ded0c3;color:#6c5343;'
    . $schrift . ';font-size:14px;width:130px;vertical-align:top">' . $h($k) . '</td><td style="padding:9px 0;border-top:1px solid #ded0c3;color:#30231c;'
    . $schrift . ';font-size:15px;vertical-align:top">' . nl2br($h($v)) . '</td></tr>';
$abschnitt = fn(string $titel, string $inhalt): string => $inhalt === '' ? '' : '<tr><td style="padding:22px 28px 0"><div style="' . $schrift
    . ';font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#70452f;font-weight:700;margin:0 0 6px">' . $h($titel)
    . '</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">' . $inhalt . '</table></td></tr>';
$unterzeile = implode(' · ', array_filter([$kunde, $firma]));
$html = '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    . '<title>' . $h($BETREFF) . '</title></head><body style="margin:0;padding:0;background:#f4eee7">'
    . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4eee7"><tr><td align="center" style="padding:24px 12px">'
    . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#fffaf4;border:1px solid #ded0c3;border-radius:14px;overflow:hidden">'
    // Kopf
    . '<tr><td style="background:#3d281b;padding:18px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
    . '<td><img src="cid:yabis-logo" width="150" height="75" alt="Yabi’s Fliesenwelt" style="display:block;border:0;color:#faf2e9;' . $schrift . ';font-size:20px;font-weight:700"></td>'
    . '<td align="right" style="' . $schrift . ';font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#ddc9b8">Neue Anfrage<br>über die Website</td>'
    . '</tr></table></td></tr>'
    // Wer und was
    . '<tr><td style="padding:26px 28px 4px"><div style="' . $schrift . ';font-size:13px;color:#6c5343;margin:0 0 6px">' . $h($gesendet)
    . ($rueckweg !== '' ? ' · wünscht <strong style="color:#70452f">' . $h($rueckweg) . '</strong>' : '') . '</div>'
    . '<div style="' . $schrift . ';font-size:30px;line-height:1.15;font-weight:700;color:#30231c;margin:0">' . $h($name) . '</div>'
    . ($unterzeile !== '' ? '<div style="' . $schrift . ';font-size:15px;color:#6c5343;margin:6px 0 0">' . $h($unterzeile) . '</div>' : '')
    . ($bereich !== '' ? '<div style="' . $schrift . ';font-size:16px;color:#30231c;margin:10px 0 0;font-weight:600">' . $h($bereich) . '</div>' : '')
    . '</td></tr>'
    . ($knoepfe !== '' ? '<tr><td style="padding:16px 28px 0">' . $knoepfe . '</td></tr>' : '')
    // Nachricht
    . '<tr><td style="padding:18px 28px 0"><div style="' . $schrift . ';font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#70452f;font-weight:700;margin:0 0 8px">Was der Kunde vorhat</div>'
    . '<div style="background:#f1e3d6;border-left:4px solid #70452f;border-radius:0 10px 10px 0;padding:14px 16px;' . $schrift . ';font-size:16px;line-height:1.5;color:#30231c">'
    . nl2br($h($nachricht)) . '</div></td></tr>'
    . $abschnitt('Projekt', $zeile('Wann', $termin) . $zeile('Menge', $menge) . $zeile('Vorhanden', implode(', ', $vorhanden))
        . $zeile('Material', $material) . $zeile('Lieferort', $zeilen['Lieferort']))
    . $abschnitt('Aus dem Anfragekorb', $warenkorb !== '' ? '<tr><td style="padding:10px 0 0;' . $schrift . ';font-size:14px;line-height:1.5;color:#30231c">' . nl2br($h($warenkorb)) . '</td></tr>' : '')
    . $abschnitt('Kontakt', $zeile('Name', $name) . $zeile('Firma', $firma) . $zeile('Telefon', $telefon) . $zeile('E-Mail', $email))
    . ($anhaenge ? $abschnitt('Anhänge', $zeile(count($anhaenge) === 1 ? '1 Datei' : count($anhaenge) . ' Dateien', implode("\n", array_column($anhaenge, 'name')))) : '')
    // Fuß
    . '<tr><td style="padding:24px 28px 26px"><div style="border-top:1px solid #ded0c3;padding-top:14px;' . $schrift . ';font-size:13px;line-height:1.5;color:#6c5343">'
    . 'Unverbindliche Anfrage, keine Bestellung.' . ($email !== '' ? ' Mit „Antworten“ schreiben Sie direkt an ' . $h($email) . '.' : '') . '<br>Gesendet über yabisfliesenwelt.de</div></td></tr>'
    . '</table></td></tr></table></body></html>';

// Aufbau: mixed → alternative (Text | related: HTML + Logo) → Anhänge
$header = ['From: ' . mb_encode_mimeheader('Website Yabis Fliesenwelt') . ' <' . $ABSENDER . '>', 'MIME-Version: 1.0'];
if ($email !== '') { $header[] = 'Reply-To: ' . mb_encode_mimeheader($name) . ' <' . $email . '>'; }
$teil = fn(string $kopf, string $daten): string => $kopf . "\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($daten)) . "\r\n";
[$gMix, $gAlt, $gRel] = array_map(fn($n) => "yabis-$n-" . bin2hex(random_bytes(8)), ['mix', 'alt', 'rel']);
$logoDatei = __DIR__ . '/assets/marke/yabis-logo-mail.png';
$related = "--$gRel\r\n" . $teil('Content-Type: text/html; charset=UTF-8', $html);
if (is_file($logoDatei)) {
    $related .= "--$gRel\r\n" . $teil("Content-Type: image/png; name=\"yabis-logo.png\"\r\nContent-ID: <yabis-logo>\r\nContent-Disposition: inline; filename=\"yabis-logo.png\"", (string)file_get_contents($logoDatei));
}
$related .= "--$gRel--\r\n";
$alternative = "--$gAlt\r\n" . $teil('Content-Type: text/plain; charset=UTF-8', $text)
             . "--$gAlt\r\nContent-Type: multipart/related; boundary=\"$gRel\"\r\n\r\n" . $related . "--$gAlt--\r\n";
$header[] = 'Content-Type: multipart/mixed; boundary="' . $gMix . '"';
$inhalt = "--$gMix\r\nContent-Type: multipart/alternative; boundary=\"$gAlt\"\r\n\r\n" . $alternative;
foreach ($anhaenge as $a) {
    $inhalt .= "--$gMix\r\n" . $teil("Content-Type: {$a['mime']}; name=\"{$a['name']}\"\r\nContent-Disposition: attachment; filename=\"{$a['name']}\"",
        (string)file_get_contents($a['pfad']));
}
$inhalt .= "--$gMix--\r\n";

$betreff = $BETREFF . ($bereich !== '' ? ': ' . $bereich : '') . ($name !== '' ? ' – ' . $name : '');
if (PHP_SAPI === 'cli' && getenv('YABIS_MAIL_DATEI')) {
    // Nur lokal zum Prüfen: Mail als .eml speichern statt senden
    $ok = (bool)file_put_contents((string)getenv('YABIS_MAIL_DATEI'), 'To: ' . $EMPFAENGER . "\r\nSubject: " . mb_encode_mimeheader($betreff) . "\r\n" . implode("\r\n", $header) . "\r\n\r\n" . $inhalt);
} else {
    $ok = @mail($EMPFAENGER, mb_encode_mimeheader($betreff), $inhalt, implode("\r\n", $header), '-f' . $ABSENDER);
}
if ($TOKEN_PFLICHT) { unset($_SESSION['form_token']); }   // kein Doppelversand

if (!$ok) { antwort(false, 'Die Anfrage konnte gerade nicht gesendet werden. Senden Sie sie bitte per WhatsApp oder rufen Sie uns an: +49 178 678 77 24.', 500); }
antwort(true, 'Wir melden uns bei Ihnen' . ($rueckweg !== '' ? ' per ' . $rueckweg : '') . '.');
