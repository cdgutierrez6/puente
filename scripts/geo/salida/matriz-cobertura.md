# Matriz de cobertura geográfica (generada)

Generada: 2026-12-16T01:35:54.350Z. NO editar a mano: se regenera con `npm run geo:matriz` (ver scripts/geo/README.md).

Los niveles "sugeridos" usan un umbral PROVISIONAL; esta matriz no autoriza a publicar un país ni a prometer "todo el mundo".

## Resumen

- Países/territorios en la matriz: 252
- Con 3 niveles utilizables (país, región, municipio): 189
- Solo país y región: 39
- Solo país: 24
- paises.json: 4.9 KB crudo / 2.1 KB gzip

## Gate de calidad: OK

| Dimensión | Estado | Detalle |
|---|---|---|
| completitud | ok | 0 líneas descartadas por formato; 0 unidades ADM1/ADM2 sin nombre. |
| unicidad | ok | 0 geonameId repetidos; 0 códigos GeoNames repetidos; 0 codMpio DANE repetidos. |
| rango | ok | DANE: 1122/1122 con centroide; 0 imposibles; 0 fuera del cuadro de Colombia; 0 sin centroide. Centroides de otros países: no medidos (requieren los zips por país). |
| referencial | ok | 0 unidades ADM2 sin ADM1 padre (0 países); 0 unidades con país ausente de countryInfo; 0 municipios DANE fuera de su departamento. |
| volumen | ok | 0 países cambian más de 5% de filas frente a la matriz previa. |
| freshness | ok | GeoNames: archivo más antiguo de 1.0 días (máximo 35). DANE (se informa, no se exige): última actualización hace 690 días. |
| lineage | ok | 4 archivos con SHA-256 y URL; 0 sin huella válida; licencias re-verificadas en la fuente. |

## Matriz (ordenada por unidades de nivel 2)

| ISO | País | Fuente | Licencia | ADM1 | ADM2 | ADM2 sin padre | Nivel sugerido | Tamaño nivel 2 (medido) |
|---|---|---|---|---:|---:|---:|---|---|
| BR | Brazil | geonames | CC-BY-4.0 | 27 | 5570 | 0 | pais-region-municipio | 147.5 KB crudo / 52.1 KB gzip; 27 shards, mayor 22.9 KB |
| RO | Romania | geonames | CC-BY-4.0 | 42 | 3181 | 0 | pais-region-municipio | 94.2 KB crudo / 34.9 KB gzip; 42 shards, mayor 3.5 KB |
| US | United States | geonames | CC-BY-4.0 | 51 | 3143 | 0 | pais-region-municipio | 89.5 KB crudo / 31.6 KB gzip; 50 shards, mayor 7.1 KB |
| RU | Russia | geonames | CC-BY-4.0 | 83 | 2648 | 0 | pais-region-municipio | 89.4 KB crudo / 34.6 KB gzip; 83 shards, mayor 3.4 KB |
| MX | Mexico | geonames | CC-BY-4.0 | 32 | 2471 | 0 | pais-region-municipio | 69.8 KB crudo / 26.0 KB gzip; 32 shards, mayor 19.8 KB |
| CA | Canada | geonames | CC-BY-4.0 | 13 | 1641 | 0 | pais-region-municipio | 45.0 KB crudo / 16.7 KB gzip; 12 shards, mayor 20.5 KB |
| JP | Japan | geonames | CC-BY-4.0 | 47 | 1190 | 0 | pais-region-municipio | 30.2 KB crudo / 9.4 KB gzip |
| CO | Colombia | dane-divipola | CC-BY-SA-4.0 | 33 | 1122 | 0 | pais-region-municipio | 24.5 KB crudo / 8.7 KB gzip |
| TR | Turkey | geonames | CC-BY-4.0 | 81 | 974 | 0 | pais-region-municipio | 27.9 KB crudo / 8.1 KB gzip |
| TH | Thailand | geonames | CC-BY-4.0 | 77 | 928 | 0 | pais-region-municipio | 28.7 KB crudo / 7.9 KB gzip |
| PR | Puerto Rico | geonames | CC-BY-4.0 | 78 | 902 | 0 | pais-region-municipio | 27.9 KB crudo / 6.7 KB gzip |
| JM | Jamaica | geonames | CC-BY-4.0 | 14 | 825 | 0 | pais-region-municipio | 21.3 KB crudo / 7.0 KB gzip |
| NG | Nigeria | geonames | CC-BY-4.0 | 37 | 785 | 0 | pais-region-municipio | 17.6 KB crudo / 6.0 KB gzip |
| IN | India | geonames | CC-BY-4.0 | 36 | 763 | 0 | pais-region-municipio | 18.4 KB crudo / 7.1 KB gzip |
| VN | Vietnam | geonames | CC-BY-4.0 | 34 | 723 | 0 | pais-region-municipio | 23.9 KB crudo / 6.2 KB gzip |
| CY | Cyprus | geonames | CC-BY-4.0 | 6 | 615 | 0 | pais-region-municipio | 15.8 KB crudo / 5.2 KB gzip |
| LV | Latvia | geonames | CC-BY-4.0 | 43 | 587 | 0 | pais-region-municipio | 17.7 KB crudo / 4.5 KB gzip |
| HR | Croatia | geonames | CC-BY-4.0 | 21 | 572 | 0 | pais-region-municipio | 15.0 KB crudo / 5.2 KB gzip |
| DZ | Algeria | geonames | CC-BY-4.0 | 58 | 548 | 0 | pais-region-municipio | 14.2 KB crudo / 4.8 KB gzip |
| LC | Saint Lucia | geonames | CC-BY-4.0 | 10 | 546 | 0 | pais-region-municipio | 15.0 KB crudo / 4.9 KB gzip |
| AU | Australia | geonames | CC-BY-4.0 | 8 | 540 | 0 | pais-region-municipio | 13.3 KB crudo / 4.8 KB gzip |
| AR | Argentina | geonames | CC-BY-4.0 | 24 | 529 | 0 | pais-region-municipio | 20.3 KB crudo / 5.3 KB gzip |
| ID | Indonesia | geonames | CC-BY-4.0 | 38 | 514 | 0 | pais-region-municipio | 17.1 KB crudo / 4.9 KB gzip |
| IR | Iran | geonames | CC-BY-4.0 | 31 | 433 | 0 | pais-region-municipio | 10.0 KB crudo / 3.8 KB gzip |
| AF | Afghanistan | geonames | CC-BY-4.0 | 34 | 398 | 0 | pais-region-municipio | 9.9 KB crudo / 3.7 KB gzip |
| MN | Mongolia | geonames | CC-BY-4.0 | 22 | 386 | 0 | pais-region-municipio | 9.2 KB crudo / 2.8 KB gzip |
| PL | Poland | geonames | CC-BY-4.0 | 16 | 380 | 0 | pais-region-municipio | 11.5 KB crudo / 3.1 KB gzip |
| CN | China | geonames | CC-BY-4.0 | 31 | 360 | 0 | pais-region-municipio | 9.8 KB crudo / 3.2 KB gzip |
| NO | Norway | geonames | CC-BY-4.0 | 15 | 357 | 0 | pais-region-municipio | 7.8 KB crudo / 3.0 KB gzip |
| NL | The Netherlands | geonames | CC-BY-4.0 | 12 | 342 | 0 | pais-region-municipio | 10.9 KB crudo / 3.4 KB gzip |
| GT | Guatemala | geonames | CC-BY-4.0 | 22 | 340 | 0 | pais-region-municipio | 13.6 KB crudo / 3.5 KB gzip |
| VE | Venezuela | geonames | CC-BY-4.0 | 25 | 335 | 0 | pais-region-municipio | 11.9 KB crudo / 3.3 KB gzip |
| YE | Yemen | geonames | CC-BY-4.0 | 22 | 333 | 0 | pais-region-municipio | 7.8 KB crudo / 2.8 KB gzip |
| PT | Portugal | geonames | CC-BY-4.0 | 20 | 308 | 0 | pais-region-municipio | 7.7 KB crudo / 2.8 KB gzip |
| HN | Honduras | geonames | CC-BY-4.0 | 18 | 298 | 0 | pais-region-municipio | 7.5 KB crudo / 2.8 KB gzip |
| SE | Sweden | geonames | CC-BY-4.0 | 21 | 290 | 0 | pais-region-municipio | 8.5 KB crudo / 2.9 KB gzip |
| KZ | Kazakhstan | geonames | CC-BY-4.0 | 21 | 279 | 0 | pais-region-municipio | 9.2 KB crudo / 2.9 KB gzip |
| BG | Bulgaria | geonames | CC-BY-4.0 | 28 | 265 | 0 | pais-region-municipio | 8.1 KB crudo / 2.5 KB gzip |
| GH | Ghana | geonames | CC-BY-4.0 | 16 | 265 | 0 | pais-region-municipio | 7.6 KB crudo / 2.4 KB gzip |
| TN | Tunisia | geonames | CC-BY-4.0 | 24 | 264 | 0 | pais-region-municipio | 7.0 KB crudo / 2.6 KB gzip |
| PY | Paraguay | geonames | CC-BY-4.0 | 18 | 246 | 0 | pais-region-municipio | 6.7 KB crudo / 2.5 KB gzip |
| KR | South Korea | geonames | CC-BY-4.0 | 17 | 229 | 0 | pais-region-municipio | 5.6 KB crudo / 1.8 KB gzip |
| LR | Liberia | geonames | CC-BY-4.0 | 15 | 224 | 0 | pais-region-municipio | 5.9 KB crudo / 2.0 KB gzip |
| EC | Ecuador | geonames | CC-BY-4.0 | 24 | 221 | 0 | pais-region-municipio | 5.7 KB crudo / 2.3 KB gzip |
| UZ | Uzbekistan | geonames | CC-BY-4.0 | 14 | 221 | 0 | pais-region-municipio | 6.4 KB crudo / 2.1 KB gzip |
| SD | Sudan | geonames | CC-BY-4.0 | 18 | 211 | 0 | pais-region-municipio | 5.5 KB crudo / 2.0 KB gzip |
| KP | North Korea | geonames | CC-BY-4.0 | 13 | 201 | 0 | pais-region-municipio | 5.4 KB crudo / 1.7 KB gzip |
| KH | Cambodia | geonames | CC-BY-4.0 | 25 | 199 | 0 | pais-region-municipio | 5.5 KB crudo / 2.1 KB gzip |
| HU | Hungary | geonames | CC-BY-4.0 | 20 | 197 | 0 | pais-region-municipio | 6.3 KB crudo / 1.7 KB gzip |
| PE | Peru | geonames | CC-BY-4.0 | 26 | 196 | 0 | pais-region-municipio | 6.4 KB crudo / 2.0 KB gzip |
| CD | Democratic Republic of the Congo | geonames | CC-BY-4.0 | 26 | 195 | 0 | pais-region-municipio | 4.4 KB crudo / 1.6 KB gzip |
| GB | United Kingdom | geonames | CC-BY-4.0 | 4 | 185 | 0 | pais-region-municipio | 5.3 KB crudo / 2.0 KB gzip |
| SB | Solomon Islands | geonames | CC-BY-4.0 | 10 | 183 | 0 | pais-region-municipio | 4.5 KB crudo / 1.6 KB gzip |
| TZ | Tanzania | geonames | CC-BY-4.0 | 31 | 170 | 0 | pais-region-municipio | 4.1 KB crudo / 1.6 KB gzip |
| CU | Cuba | geonames | CC-BY-4.0 | 16 | 167 | 0 | pais-region-municipio | 5.5 KB crudo / 1.9 KB gzip |
| MZ | Mozambique | geonames | CC-BY-4.0 | 11 | 164 | 0 | pais-region-municipio | 4.9 KB crudo / 1.6 KB gzip |
| AO | Angola | geonames | CC-BY-4.0 | 21 | 161 | 0 | pais-region-municipio | 3.7 KB crudo / 1.5 KB gzip |
| BY | Belarus | geonames | CC-BY-4.0 | 7 | 158 | 0 | pais-region-municipio | 4.7 KB crudo / 1.6 KB gzip |
| PK | Pakistan | geonames | CC-BY-4.0 | 7 | 157 | 0 | pais-region-municipio | 4.8 KB crudo / 1.7 KB gzip |
| DO | Dominican Republic | geonames | CC-BY-4.0 | 32 | 155 | 0 | pais-region-municipio | 4.1 KB crudo / 1.7 KB gzip |
| NI | Nicaragua | geonames | CC-BY-4.0 | 17 | 153 | 0 | pais-region-municipio | 5.6 KB crudo / 1.7 KB gzip |
| CH | Switzerland | geonames | CC-BY-4.0 | 26 | 149 | 0 | pais-region-municipio | 4.6 KB crudo / 1.5 KB gzip |
| LA | Laos | geonames | CC-BY-4.0 | 18 | 148 | 0 | pais-region-municipio | 4.1 KB crudo / 1.3 KB gzip |
| UA | Ukraine | geonames | CC-BY-4.0 | 27 | 146 | 0 | pais-region-municipio | 4.3 KB crudo / 1.6 KB gzip |
| MY | Malaysia | geonames | CC-BY-4.0 | 16 | 144 | 0 | pais-region-municipio | 3.5 KB crudo / 1.4 KB gzip |
| EG | Egypt | geonames | CC-BY-4.0 | 27 | 138 | 0 | pais-region-municipio | 4.3 KB crudo / 1.6 KB gzip |
| TD | Chad | geonames | CC-BY-4.0 | 23 | 133 | 0 | pais-region-municipio | 3.3 KB crudo / 1.2 KB gzip |
| UY | Uruguay | geonames | CC-BY-4.0 | 19 | 124 | 0 | pais-region-municipio | 3.4 KB crudo / 1.3 KB gzip |
| ET | Ethiopia | geonames | CC-BY-4.0 | 14 | 123 | 0 | pais-region-municipio | 3.3 KB crudo / 1.2 KB gzip |
| SA | Saudi Arabia | geonames | CC-BY-4.0 | 13 | 123 | 0 | pais-region-municipio | 3.2 KB crudo / 1.2 KB gzip |
| IQ | Iraq | geonames | CC-BY-4.0 | 19 | 122 | 0 | pais-region-municipio | 3.6 KB crudo / 1.3 KB gzip |
| UG | Uganda | geonames | CC-BY-4.0 | 4 | 122 | 0 | pais-region-municipio | 3.6 KB crudo / 1.0 KB gzip |
| BI | Burundi | geonames | CC-BY-4.0 | 16 | 119 | 0 | pais-region-municipio | 2.8 KB crudo / 1.0 KB gzip |
| MG | Madagascar | geonames | CC-BY-4.0 | 23 | 119 | 0 | pais-region-municipio | 3.4 KB crudo / 1.2 KB gzip |
| BO | Bolivia | geonames | CC-BY-4.0 | 9 | 112 | 0 | pais-region-municipio | 3.7 KB crudo / 1.4 KB gzip |
| IT | Italy | geonames | CC-BY-4.0 | 20 | 110 | 0 | pais-region-municipio | 3.6 KB crudo / 1.2 KB gzip |
| KW | Kuwait | geonames | CC-BY-4.0 | 6 | 109 | 0 | pais-region-municipio | 3.4 KB crudo / 1.2 KB gzip |
| ZM | Zambia | geonames | CC-BY-4.0 | 10 | 108 | 0 | pais-region-municipio | 3.2 KB crudo / 1.0 KB gzip |
| LU | Luxembourg | geonames | CC-BY-4.0 | 12 | 100 | 0 | pais-region-municipio | 2.4 KB crudo / 1.0 KB gzip |
| DK | Denmark | geonames | CC-BY-4.0 | 5 | 99 | 0 | pais-region-municipio | 3.0 KB crudo / 1.0 KB gzip |
| CZ | Czechia | geonames | CC-BY-4.0 | 14 | 98 | 0 | pais-region-municipio | 2.8 KB crudo / 1.0 KB gzip |
| FR | France | geonames | CC-BY-4.0 | 13 | 96 | 0 | pais-region-municipio | 2.3 KB crudo / 1.0 KB gzip |
| AT | Austria | geonames | CC-BY-4.0 | 9 | 94 | 0 | pais-region-municipio | 3.8 KB crudo / 1.1 KB gzip |
| CG | Republic of the Congo | geonames | CC-BY-4.0 | 12 | 89 | 0 | pais-region-municipio | 2.0 KB crudo / 0.8 KB gzip |
| PG | Papua New Guinea | geonames | CC-BY-4.0 | 22 | 87 | 0 | pais-region-municipio | 2.1 KB crudo / 1.0 KB gzip |
| PH | Philippines | geonames | CC-BY-4.0 | 17 | 87 | 0 | pais-region-municipio | 3.0 KB crudo / 0.9 KB gzip |
| SO | Somalia | geonames | CC-BY-4.0 | 18 | 87 | 0 | pais-region-municipio | 2.0 KB crudo / 0.8 KB gzip |
| GE | Georgia | geonames | CC-BY-4.0 | 12 | 84 | 0 | pais-region-municipio | 2.8 KB crudo / 1.0 KB gzip |
| AM | Armenia | geonames | CC-BY-4.0 | 11 | 82 | 0 | pais-region-municipio | 2.8 KB crudo / 0.7 KB gzip |
| CR | Costa Rica | geonames | CC-BY-4.0 | 7 | 82 | 0 | pais-region-municipio | 1.9 KB crudo / 0.8 KB gzip |
| PA | Panama | geonames | CC-BY-4.0 | 14 | 82 | 0 | pais-region-municipio | 2.6 KB crudo / 0.9 KB gzip |
| EE | Estonia | geonames | CC-BY-4.0 | 15 | 79 | 0 | pais-region-municipio | 2.1 KB crudo / 0.7 KB gzip |
| SK | Slovakia | geonames | CC-BY-4.0 | 8 | 79 | 0 | pais-region-municipio | 2.4 KB crudo / 0.9 KB gzip |
| FM | Micronesia | geonames | CC-BY-4.0 | 4 | 78 | 0 | pais-region-municipio | 2.6 KB crudo / 0.6 KB gzip |
| BJ | Benin | geonames | CC-BY-4.0 | 12 | 77 | 0 | pais-region-municipio | 2.1 KB crudo / 0.8 KB gzip |
| NP | Nepal | geonames | CC-BY-4.0 | 7 | 77 | 0 | pais-region-municipio | 1.8 KB crudo / 0.7 KB gzip |
| MA | Morocco | geonames | CC-BY-4.0 | 12 | 75 | 0 | pais-region-municipio | 1.9 KB crudo / 0.9 KB gzip |
| TJ | Tajikistan | geonames | CC-BY-4.0 | 5 | 75 | 0 | pais-region-municipio | 2.3 KB crudo / 0.9 KB gzip |
| MM | Myanmar | geonames | CC-BY-4.0 | 15 | 73 | 0 | pais-region-municipio | 2.1 KB crudo / 0.7 KB gzip |
| CF | Central African Republic | geonames | CC-BY-4.0 | 20 | 71 | 0 | pais-region-municipio | 1.7 KB crudo / 0.6 KB gzip |
| SR | Suriname | geonames | CC-BY-4.0 | 10 | 68 | 0 | pais-region-municipio | 1.8 KB crudo / 0.7 KB gzip |
| NE | Niger | geonames | CC-BY-4.0 | 8 | 67 | 0 | pais-region-municipio | 2.0 KB crudo / 0.8 KB gzip |
| FI | Finland | geonames | CC-BY-4.0 | 18 | 66 | 0 | pais-region-municipio | 1.6 KB crudo / 0.7 KB gzip |
| NZ | New Zealand | geonames | CC-BY-4.0 | 17 | 66 | 0 | pais-region-municipio | 2.1 KB crudo / 0.7 KB gzip |
| TL | Timor Leste | geonames | CC-BY-4.0 | 13 | 65 | 0 | pais-region-municipio | 1.4 KB crudo / 0.6 KB gzip |
| BD | Bangladesh | geonames | CC-BY-4.0 | 8 | 64 | 0 | pais-region-municipio | 1.5 KB crudo / 0.6 KB gzip |
| IS | Iceland | geonames | CC-BY-4.0 | 8 | 64 | 0 | pais-region-municipio | 2.0 KB crudo / 0.8 KB gzip |
| ZW | Zimbabwe | geonames | CC-BY-4.0 | 10 | 62 | 0 | pais-region-municipio | 1.8 KB crudo / 0.6 KB gzip |
| AL | Albania | geonames | CC-BY-4.0 | 12 | 61 | 0 | pais-region-municipio | 1.9 KB crudo / 0.5 KB gzip |
| OM | Oman | geonames | CC-BY-4.0 | 11 | 61 | 0 | pais-region-municipio | 1.6 KB crudo / 0.7 KB gzip |
| SY | Syria | geonames | CC-BY-4.0 | 14 | 61 | 0 | pais-region-municipio | 1.9 KB crudo / 0.7 KB gzip |
| LT | Lithuania | geonames | CC-BY-4.0 | 10 | 60 | 0 | pais-region-municipio | 1.5 KB crudo / 0.6 KB gzip |
| CM | Cameroon | geonames | CC-BY-4.0 | 10 | 58 | 0 | pais-region-municipio | 1.7 KB crudo / 0.7 KB gzip |
| ER | Eritrea | geonames | CC-BY-4.0 | 6 | 58 | 0 | pais-region-municipio | 1.6 KB crudo / 0.6 KB gzip |
| TM | Turkmenistan | geonames | CC-BY-4.0 | 6 | 57 | 0 | pais-region-municipio | 1.8 KB crudo / 0.6 KB gzip |
| CL | Chile | geonames | CC-BY-4.0 | 16 | 56 | 0 | pais-region-municipio | 2.0 KB crudo / 0.7 KB gzip |
| MR | Mauritania | geonames | CC-BY-4.0 | 15 | 55 | 0 | pais-region-municipio | 1.2 KB crudo / 0.6 KB gzip |
| GR | Greece | geonames | CC-BY-4.0 | 14 | 54 | 0 | pais-region-municipio | 1.6 KB crudo / 0.7 KB gzip |
| JO | Jordan | geonames | CC-BY-4.0 | 12 | 53 | 0 | pais-region-municipio | 2.0 KB crudo / 0.6 KB gzip |
| ES | Spain | geonames | CC-BY-4.0 | 19 | 52 | 0 | pais-region-municipio | 1.7 KB crudo / 0.6 KB gzip |
| ZA | South Africa | geonames | CC-BY-4.0 | 9 | 52 | 0 | pais-region-municipio | 2.4 KB crudo / 0.7 KB gzip |
| ML | Mali | geonames | CC-BY-4.0 | 11 | 50 | 0 | pais-region-municipio | 1.4 KB crudo / 0.5 KB gzip |
| GA | Gabon | geonames | CC-BY-4.0 | 9 | 48 | 0 | pais-region-municipio | 1.4 KB crudo / 0.5 KB gzip |
| PF | French Polynesia | geonames | CC-BY-4.0 | 5 | 48 | 0 | pais-region-municipio | 1.1 KB crudo / 0.4 KB gzip |
| NA | Namibia | geonames | CC-BY-4.0 | 14 | 47 | 0 | pais-region-municipio | 1.4 KB crudo / 0.6 KB gzip |
| BF | Burkina Faso | geonames | CC-BY-4.0 | 13 | 45 | 0 | pais-region-municipio | 1.5 KB crudo / 0.5 KB gzip |
| KG | Kyrgyzstan | geonames | CC-BY-4.0 | 9 | 45 | 0 | pais-region-municipio | 1.2 KB crudo / 0.5 KB gzip |
| SN | Senegal | geonames | CC-BY-4.0 | 14 | 45 | 0 | pais-region-municipio | 1.3 KB crudo / 0.6 KB gzip |
| SV | El Salvador | geonames | CC-BY-4.0 | 14 | 44 | 0 | pais-region-municipio | 1.6 KB crudo / 0.4 KB gzip |
| HT | Haiti | geonames | CC-BY-4.0 | 10 | 42 | 0 | pais-region-municipio | 1.4 KB crudo / 0.6 KB gzip |
| BN | Brunei | geonames | CC-BY-4.0 | 4 | 40 | 0 | pais-region-municipio | 1.1 KB crudo / 0.4 KB gzip |
| GW | Guinea-Bissau | geonames | CC-BY-4.0 | 9 | 39 | 0 | pais-region-municipio | 1.0 KB crudo / 0.4 KB gzip |
| SZ | Eswatini | geonames | CC-BY-4.0 | 4 | 38 | 0 | pais-region-municipio | 1.0 KB crudo / 0.4 KB gzip |
| XK | Kosovo | geonames | CC-BY-4.0 | 7 | 38 | 0 | pais-region-municipio | 1.1 KB crudo / 0.5 KB gzip |
| GM | Gambia | geonames | CC-BY-4.0 | 6 | 37 | 0 | pais-region-municipio | 1.1 KB crudo / 0.4 KB gzip |
| TT | Trinidad and Tobago | geonames | CC-BY-4.0 | 15 | 36 | 0 | pais-region-municipio | 1.1 KB crudo / 0.4 KB gzip |
| GN | Guinea | geonames | CC-BY-4.0 | 8 | 34 | 0 | pais-region-municipio | 1.0 KB crudo / 0.4 KB gzip |
| CI | Ivory Coast | geonames | CC-BY-4.0 | 14 | 33 | 0 | pais-region-municipio | 0.8 KB crudo / 0.4 KB gzip |
| KI | Kiribati | geonames | CC-BY-4.0 | 3 | 33 | 0 | pais-region-municipio | 0.7 KB crudo / 0.3 KB gzip |
| NC | New Caledonia | geonames | CC-BY-4.0 | 3 | 33 | 0 | pais-region-municipio | 0.7 KB crudo / 0.4 KB gzip |
| CV | Cabo Verde | geonames | CC-BY-4.0 | 22 | 32 | 0 | pais-region-municipio | 1.1 KB crudo / 0.4 KB gzip |
| GQ | Equatorial Guinea | geonames | CC-BY-4.0 | 8 | 32 | 0 | pais-region-municipio | 0.8 KB crudo / 0.4 KB gzip |
| KE | Kenya | geonames | CC-BY-4.0 | 47 | 32 | 0 | pais-region-municipio | 0.9 KB crudo / 0.4 KB gzip |
| IE | Ireland | geonames | CC-BY-4.0 | 4 | 31 | 0 | pais-region-municipio | 0.8 KB crudo / 0.4 KB gzip |
| LB | Lebanon | geonames | CC-BY-4.0 | 8 | 30 | 0 | pais-region-municipio | 0.9 KB crudo / 0.4 KB gzip |
| RW | Rwanda | geonames | CC-BY-4.0 | 5 | 30 | 0 | pais-region-municipio | 0.9 KB crudo / 0.3 KB gzip |
| TG | Togo | geonames | CC-BY-4.0 | 5 | 30 | 0 | pais-region-municipio | 0.7 KB crudo / 0.3 KB gzip |
| FO | Faroe Islands | geonames | CC-BY-4.0 | 6 | 29 | 0 | pais-region-municipio | 0.7 KB crudo / 0.4 KB gzip |
| AE | United Arab Emirates | geonames | CC-BY-4.0 | 7 | 28 | 0 | pais-region-municipio | 0.7 KB crudo / 0.3 KB gzip |
| MW | Malawi | geonames | CC-BY-4.0 | 3 | 28 | 0 | pais-region-municipio | 0.8 KB crudo / 0.3 KB gzip |
| SS | South Sudan | geonames | CC-BY-4.0 | 10 | 28 | 0 | pais-region-municipio | 0.8 KB crudo / 0.4 KB gzip |
| BT | Bhutan | geonames | CC-BY-4.0 | 20 | 27 | 0 | pais-region-municipio | 0.6 KB crudo / 0.3 KB gzip |
| BW | Botswana | geonames | CC-BY-4.0 | 16 | 25 | 0 | pais-region-municipio | 0.6 KB crudo / 0.3 KB gzip |
| LK | Sri Lanka | geonames | CC-BY-4.0 | 9 | 25 | 0 | pais-region-municipio | 0.8 KB crudo / 0.3 KB gzip |
| RS | Serbia | geonames | CC-BY-4.0 | 2 | 25 | 0 | pais-region-municipio | 0.6 KB crudo / 0.3 KB gzip |
| TO | Tonga | geonames | CC-BY-4.0 | 5 | 23 | 0 | pais-region-municipio | 0.5 KB crudo / 0.2 KB gzip |
| TW | Taiwan | geonames | CC-BY-4.0 | 4 | 22 | 0 | pais-region-municipio | 0.5 KB crudo / 0.3 KB gzip |
| AZ | Azerbaijan | geonames | CC-BY-4.0 | 71 | 21 | 0 | pais-region-municipio | 0.6 KB crudo / 0.3 KB gzip |
| VI | U.S. Virgin Islands | geonames | CC-BY-4.0 | 3 | 20 | 0 | pais-region-municipio | 0.5 KB crudo / 0.2 KB gzip |
| DE | Germany | geonames | CC-BY-4.0 | 16 | 19 | 0 | pais-region-municipio | 0.7 KB crudo / 0.3 KB gzip |
| IL | Israel | geonames | CC-BY-4.0 | 7 | 17 | 0 | pais-region-municipio | 0.5 KB crudo / 0.3 KB gzip |
| SI | Slovenia | geonames | CC-BY-4.0 | 212 | 17 | 0 | pais-region-municipio | 0.5 KB crudo / 0.2 KB gzip |
| AX | Aland Islands | geonames | CC-BY-4.0 | 3 | 16 | 0 | pais-region-municipio | 0.3 KB crudo / 0.2 KB gzip |
| PS | Palestinian Territory | geonames | CC-BY-4.0 | 2 | 16 | 0 | pais-region-municipio | 0.4 KB crudo / 0.2 KB gzip |
| SL | Sierra Leone | geonames | CC-BY-4.0 | 5 | 16 | 0 | pais-region-municipio | 0.5 KB crudo / 0.2 KB gzip |
| FJ | Fiji | geonames | CC-BY-4.0 | 5 | 15 | 0 | pais-region-municipio | 0.4 KB crudo / 0.2 KB gzip |
| LS | Lesotho | geonames | CC-BY-4.0 | 10 | 15 | 0 | pais-region-municipio | 0.4 KB crudo / 0.2 KB gzip |
| AS | American Samoa | geonames | CC-BY-4.0 | 5 | 14 | 0 | pais-region-municipio | 0.4 KB crudo / 0.2 KB gzip |
| WS | Samoa | geonames | CC-BY-4.0 | 11 | 14 | 0 | pais-region-municipio | 0.4 KB crudo / 0.2 KB gzip |
| MP | Northern Mariana Islands | geonames | CC-BY-4.0 | 4 | 12 | 0 | pais-region-municipio | 0.4 KB crudo / 0.2 KB gzip |
| BA | Bosnia and Herzegovina | geonames | CC-BY-4.0 | 3 | 11 | 0 | pais-region-municipio | 0.4 KB crudo / 0.2 KB gzip |
| BE | Belgium | geonames | CC-BY-4.0 | 3 | 11 | 0 | pais-region-municipio | 0.4 KB crudo / 0.2 KB gzip |
| MK | North Macedonia | geonames | CC-BY-4.0 | 71 | 10 | 0 | pais-region-municipio | 0.2 KB crudo / 0.2 KB gzip |
| CK | Cook Islands | geonames | CC-BY-4.0 | 11 | 8 | 0 | pais-region-municipio | 0.2 KB crudo / 0.1 KB gzip |
| SH | Saint Helena | geonames | CC-BY-4.0 | 3 | 8 | 0 | pais-region-municipio | 0.2 KB crudo / 0.1 KB gzip |
| ST | Sao Tome and Principe | geonames | CC-BY-4.0 | 2 | 7 | 0 | pais-region-municipio | 0.2 KB crudo / 0.1 KB gzip |
| TF | French Southern Territories | geonames | CC-BY-4.0 | 5 | 5 | 0 | pais-region-municipio | 0.1 KB crudo / 0.1 KB gzip |
| WF | Wallis and Futuna | geonames | CC-BY-4.0 | 3 | 5 | 0 | pais-region-municipio | 0.1 KB crudo / 0.1 KB gzip |
| SJ | Svalbard and Jan Mayen | geonames | CC-BY-4.0 | 2 | 4 | 0 | pais-region-municipio | 0.1 KB crudo / 0.1 KB gzip |
| DJ | Djibouti | geonames | CC-BY-4.0 | 6 | 3 | 0 | pais-region-municipio | 0.1 KB crudo / 0.1 KB gzip |
| GL | Greenland | geonames | CC-BY-4.0 | 5 | 3 | 0 | pais-region-municipio | 0.1 KB crudo / 0.1 KB gzip |
| BZ | Belize | geonames | CC-BY-4.0 | 6 | 2 | 0 | pais-region-municipio | 0.0 KB crudo / 0.1 KB gzip |
| GF | French Guiana | geonames | CC-BY-4.0 | 1 | 1 | 0 | pais-region-municipio | 0.0 KB crudo / 0.0 KB gzip |
| GP | Guadeloupe | geonames | CC-BY-4.0 | 1 | 1 | 0 | pais-region-municipio | 0.0 KB crudo / 0.0 KB gzip |
| LY | Libya | geonames | CC-BY-4.0 | 22 | 1 | 0 | pais-region-municipio | 0.0 KB crudo / 0.1 KB gzip |
| MQ | Martinique | geonames | CC-BY-4.0 | 1 | 1 | 0 | pais-region-municipio | 0.0 KB crudo / 0.0 KB gzip |
| PW | Palau | geonames | CC-BY-4.0 | 16 | 1 | 0 | pais-region-municipio | 0.0 KB crudo / 0.0 KB gzip |
| RE | Reunion | geonames | CC-BY-4.0 | 1 | 1 | 0 | pais-region-municipio | 0.0 KB crudo / 0.0 KB gzip |
| TV | Tuvalu | geonames | CC-BY-4.0 | 8 | 1 | 0 | pais-region-municipio | 0.0 KB crudo / 0.0 KB gzip |
| AD | Andorra | geonames | CC-BY-4.0 | 7 | 0 | 0 | pais-region | 0.2 (solo N1) |
| AG | Antigua and Barbuda | geonames | CC-BY-4.0 | 8 | 0 | 0 | pais-region | 0.2 (solo N1) |
| AI | Anguilla | geonames | CC-BY-4.0 | 14 | 0 | 0 | pais-region | 0.4 (solo N1) |
| AN | Netherlands Antilles | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| AQ | Antarctica | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| AW | Aruba | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| BB | Barbados | geonames | CC-BY-4.0 | 11 | 0 | 0 | pais-region | 0.3 (solo N1) |
| BH | Bahrain | geonames | CC-BY-4.0 | 4 | 0 | 0 | pais-region | 0.1 (solo N1) |
| BL | Saint Barthelemy | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| BM | Bermuda | geonames | CC-BY-4.0 | 11 | 0 | 0 | pais-region | 0.3 (solo N1) |
| BQ | Bonaire, Saint Eustatius and Saba | geonames | CC-BY-4.0 | 3 | 0 | 0 | pais-region | 0.1 (solo N1) |
| BS | Bahamas | geonames | CC-BY-4.0 | 32 | 0 | 0 | pais-region | 0.8 (solo N1) |
| BV | Bouvet Island | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| CC | Cocos Islands | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| CS | Serbia and Montenegro | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| CW | Curacao | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| CX | Christmas Island | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| DM | Dominica | geonames | CC-BY-4.0 | 10 | 0 | 0 | pais-region | 0.3 (solo N1) |
| EH | Western Sahara | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| FK | Falkland Islands | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| GD | Grenada | geonames | CC-BY-4.0 | 7 | 0 | 0 | pais-region | 0.2 (solo N1) |
| GG | Guernsey | geonames | CC-BY-4.0 | 11 | 0 | 0 | pais-region | 0.3 (solo N1) |
| GI | Gibraltar | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| GS | South Georgia and the South Sandwich Islands | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| GU | Guam | geonames | CC-BY-4.0 | 19 | 0 | 0 | pais-region | 0.4 (solo N1) |
| GY | Guyana | geonames | CC-BY-4.0 | 10 | 0 | 0 | pais-region | 0.3 (solo N1) |
| HK | Hong Kong | geonames | CC-BY-4.0 | 18 | 0 | 0 | pais-region | 0.5 (solo N1) |
| HM | Heard Island and McDonald Islands | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| IM | Isle of Man | geonames | CC-BY-4.0 | 24 | 0 | 0 | pais-region | 0.5 (solo N1) |
| IO | British Indian Ocean Territory | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| JE | Jersey | geonames | CC-BY-4.0 | 12 | 0 | 0 | pais-region | 0.3 (solo N1) |
| KM | Comoros | geonames | CC-BY-4.0 | 3 | 0 | 0 | pais-region | 0.1 (solo N1) |
| KN | Saint Kitts and Nevis | geonames | CC-BY-4.0 | 14 | 0 | 0 | pais-region | 0.5 (solo N1) |
| KY | Cayman Islands | geonames | CC-BY-4.0 | 6 | 0 | 0 | pais-region | 0.2 (solo N1) |
| LI | Liechtenstein | geonames | CC-BY-4.0 | 11 | 0 | 0 | pais-region | 0.2 (solo N1) |
| MC | Monaco | geonames | CC-BY-4.0 | 1 | 0 | 0 | pais-region | 0.0 (solo N1) |
| MD | Moldova | geonames | CC-BY-4.0 | 37 | 0 | 0 | pais-region | 0.9 (solo N1) |
| ME | Montenegro | geonames | CC-BY-4.0 | 25 | 0 | 0 | pais-region | 0.6 (solo N1) |
| MF | Saint Martin | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| MH | Marshall Islands | geonames | CC-BY-4.0 | 33 | 0 | 0 | pais-region | 0.9 (solo N1) |
| MO | Macao | geonames | CC-BY-4.0 | 8 | 0 | 0 | pais-region | 0.2 (solo N1) |
| MS | Montserrat | geonames | CC-BY-4.0 | 3 | 0 | 0 | pais-region | 0.1 (solo N1) |
| MT | Malta | geonames | CC-BY-4.0 | 68 | 0 | 0 | pais-region | 1.6 (solo N1) |
| MU | Mauritius | geonames | CC-BY-4.0 | 12 | 0 | 0 | pais-region | 0.3 (solo N1) |
| MV | Maldives | geonames | CC-BY-4.0 | 21 | 0 | 0 | pais-region | 0.6 (solo N1) |
| NF | Norfolk Island | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| NR | Nauru | geonames | CC-BY-4.0 | 14 | 0 | 0 | pais-region | 0.4 (solo N1) |
| NU | Niue | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| PM | Saint Pierre and Miquelon | geonames | CC-BY-4.0 | 2 | 0 | 0 | pais-region | 0.1 (solo N1) |
| PN | Pitcairn | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| QA | Qatar | geonames | CC-BY-4.0 | 8 | 0 | 0 | pais-region | 0.2 (solo N1) |
| SC | Seychelles | geonames | CC-BY-4.0 | 28 | 0 | 0 | pais-region | 0.7 (solo N1) |
| SG | Singapore | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| SM | San Marino | geonames | CC-BY-4.0 | 9 | 0 | 0 | pais-region | 0.2 (solo N1) |
| SX | Sint Maarten | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| TC | Turks and Caicos Islands | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| TK | Tokelau | geonames | CC-BY-4.0 | 3 | 0 | 0 | pais-region | 0.1 (solo N1) |
| UM | United States Minor Outlying Islands | geonames | CC-BY-4.0 | 9 | 0 | 0 | pais-region | 0.2 (solo N1) |
| VA | Vatican | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| VC | Saint Vincent and the Grenadines | geonames | CC-BY-4.0 | 6 | 0 | 0 | pais-region | 0.2 (solo N1) |
| VG | British Virgin Islands | geonames | CC-BY-4.0 | 0 | 0 | 0 | solo-pais | - |
| VU | Vanuatu | geonames | CC-BY-4.0 | 6 | 0 | 0 | pais-region | 0.1 (solo N1) |
| YT | Mayotte | geonames | CC-BY-4.0 | 17 | 0 | 0 | pais-region | 0.4 (solo N1) |

## Atribución requerida (una por fuente; el texto exacto por fila está en el JSON)

- Datos: GeoNames (https://www.geonames.org), licencia Creative Commons Atribución 4.0.
- Fuente: Departamento Administrativo Nacional de Estadística (DANE), DIVIPOLA, vía Datos Abiertos Colombia (datos.gov.co), licencia CC BY-SA 4.0.
