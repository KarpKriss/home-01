const COMPONENT_TYPES = {
  "format": "house-studio/types",
  "version": 1,
  "categories": {
    "socket": "Gniazda",
    "switch": "Łączniki",
    "light": "Oświetlenie",
    "cable": "Przewody",
    "protection": "Zabezpieczenia",
    "load": "Odbiorniki",
    "accessory": "Akcesoria instalacyjne",
    "media": "Sieć i TV",
    "feed": "Przyłącza",
    "unknown": "Do ustalenia"
  },
  "filters": [
    [
      "switch",
      "bolt",
      "Ł"
    ],
    [
      "socket",
      "plug",
      "G"
    ],
    [
      "media",
      "desk",
      "T"
    ],
    [
      "feed",
      "wire",
      "P"
    ],
    [
      "unknown",
      "help",
      "?"
    ]
  ],
  "types": [
    {
      "id": "socket",
      "category": "socket",
      "name": "Gniazdo",
      "description": "Moduł gniazda w ramce.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          35
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M3 16a9 9 0 0 1 18 0H3M9 10v3m6-3v3M12 16v5",
      "terminals": [
        "A",
        "B",
        "PE"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wolne",
        "Zajęte"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wolne",
          "after": "Zajęte"
        },
        {
          "event": "zmień",
          "before": "Zajęte",
          "after": "Wolne"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "splash",
      "category": "socket",
      "name": "Gniazdo z klapką",
      "description": "Gniazdo z osłoną. Klasa ochrony niepotwierdzona.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          40
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M3 16a9 9 0 0 1 18 0H3M9 10v3m6-3v3M12 16v5",
      "terminals": [
        "A",
        "B",
        "PE"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Zamknięte",
        "Otwarte"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Zamknięte",
          "after": "Otwarte"
        },
        {
          "event": "zmień",
          "before": "Otwarte",
          "after": "Zamknięte"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "switch",
      "category": "switch",
      "name": "Łącznik",
      "description": "Moduł sterujący przypisanym oświetleniem.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          30
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M5 18l13-13M13 5h5v5M7 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Włączony"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Włączony"
        },
        {
          "event": "zmień",
          "before": "Włączony",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "switch_two",
      "category": "switch",
      "name": "Łącznik dwuklawiszowy",
      "description": "Przykład dwóch niezależnych klawiszy.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          30
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M5 18l13-13M13 5h5v5M7 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
      "terminals": [
        "A",
        "B",
        "C"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "00",
        "01",
        "11",
        "10"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "00",
          "after": "01"
        },
        {
          "event": "zmień",
          "before": "01",
          "after": "11"
        },
        {
          "event": "zmień",
          "before": "11",
          "after": "10"
        },
        {
          "event": "zmień",
          "before": "10",
          "after": "00"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "House Studio · przykład własny",
      "verification": "demo"
    },
    {
      "id": "tv",
      "category": "media",
      "name": "Gniazdo TV",
      "description": "Punkt sygnału telewizyjnego.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          30
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M3 5h18v12H3zM8 21h8M12 17v4",
      "terminals": [
        "TV"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wolne",
        "Zajęte"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wolne",
          "after": "Zajęte"
        },
        {
          "event": "zmień",
          "before": "Zajęte",
          "after": "Wolne"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "rj45",
      "category": "media",
      "name": "Gniazdo RJ45",
      "description": "Punkt sieciowy.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          30
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M3 5h18v12H3zM8 21h8M12 17v4",
      "terminals": [
        "PORT"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wolne",
        "Zajęte"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wolne",
          "after": "Zajęte"
        },
        {
          "event": "zmień",
          "before": "Zajęte",
          "after": "Wolne"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "unknown",
      "category": "unknown",
      "name": "Pole do ustalenia",
      "description": "Brak jednoznacznego oznaczenia w projekcie.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          30
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M6 8a6 6 0 1 1 9 5l-3 2v2M12 20v1",
      "terminals": [],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Nieustalone"
      ],
      "transitions": [],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "frame",
      "category": "accessory",
      "name": "Ramka",
      "description": "Wspólna ramka modułów osprzętu.",
      "geometry": {
        "sizeMm": [
          85,
          85,
          12
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M5 5h14v14H5zM1 12h22M12 1v22",
      "terminals": [],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Stały"
      ],
      "transitions": [],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "box",
      "category": "accessory",
      "name": "Puszka instalacyjna",
      "description": "Obudowa do prezentacji osprzętu.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          45
        ]
      },
      "model3d": {
        "primitive": "cylinder"
      },
      "symbol2d": "M5 5h14v14H5zM1 12h22M12 1v22",
      "terminals": [],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Stały"
      ],
      "transitions": [],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "House Studio · przykład własny",
      "verification": "demo"
    },
    {
      "id": "connector",
      "category": "accessory",
      "name": "Złączka",
      "description": "Przykładowy element połączeniowy.",
      "geometry": {
        "sizeMm": [
          32,
          16,
          20
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M5 5h14v14H5zM1 12h22M12 1v22",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Rozłączona",
        "Połączona"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Rozłączona",
          "after": "Połączona"
        },
        {
          "event": "zmień",
          "before": "Połączona",
          "after": "Rozłączona"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "House Studio · przykład własny",
      "verification": "demo"
    },
    {
      "id": "wire",
      "category": "cable",
      "name": "Przewód jednożyłowy",
      "description": "Odcinek demonstracyjny bez przypisanej trasy.",
      "geometry": {
        "sizeMm": [
          8,
          300,
          8
        ]
      },
      "model3d": {
        "primitive": "cylinder"
      },
      "symbol2d": "M2 7h20M2 12h20M2 17h20M9 20l6-16",
      "terminals": [
        "A1",
        "B1"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Ciągły",
        "Przerwa"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Ciągły",
          "after": "Przerwa"
        },
        {
          "event": "zmień",
          "before": "Przerwa",
          "after": "Ciągły"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "House Studio · przykład własny",
      "verification": "demo"
    },
    {
      "id": "cable",
      "category": "cable",
      "name": "Przewód wielożyłowy",
      "description": "Przykładowy odcinek o trzech żyłach.",
      "geometry": {
        "sizeMm": [
          15,
          300,
          15
        ]
      },
      "model3d": {
        "primitive": "cylinder"
      },
      "symbol2d": "M2 7h20M2 12h20M2 17h20M9 20l6-16",
      "terminals": [
        "A1",
        "A2",
        "A3",
        "B1",
        "B2",
        "B3"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Ciągły",
        "Przerwa"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Ciągły",
          "after": "Przerwa"
        },
        {
          "event": "zmień",
          "before": "Przerwa",
          "after": "Ciągły"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "House Studio · przykład własny",
      "verification": "demo"
    },
    {
      "id": "mcb",
      "category": "protection",
      "name": "Wyłącznik nadprądowy",
      "description": "Symboliczne stany aparatu bez obliczeń zabezpieczeń.",
      "geometry": {
        "sizeMm": [
          36,
          85,
          70
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M12 1v5m-4 0h8v12H8zM12 18v5M10 15l4-6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Otwarty",
        "Zamknięty",
        "Zadziałał"
      ],
      "transitions": [
        {
          "event": "zamknij",
          "before": "Otwarty",
          "after": "Zamknięty"
        },
        {
          "event": "zadziałanie",
          "before": "Zamknięty",
          "after": "Zadziałał"
        },
        {
          "event": "reset",
          "before": "Zadziałał",
          "after": "Otwarty"
        },
        {
          "event": "otwórz",
          "before": "Zamknięty",
          "after": "Otwarty"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "House Studio · przykład własny",
      "verification": "demo"
    },
    {
      "id": "rcd",
      "category": "protection",
      "name": "Wyłącznik różnicowoprądowy",
      "description": "Symboliczne stany aparatu bez obliczeń zabezpieczeń.",
      "geometry": {
        "sizeMm": [
          36,
          85,
          70
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M12 1v5m-4 0h8v12H8zM12 18v5M10 15l4-6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Otwarty",
        "Zamknięty",
        "Zadziałał"
      ],
      "transitions": [
        {
          "event": "zamknij",
          "before": "Otwarty",
          "after": "Zamknięty"
        },
        {
          "event": "zadziałanie",
          "before": "Zamknięty",
          "after": "Zadziałał"
        },
        {
          "event": "reset",
          "before": "Zadziałał",
          "after": "Otwarty"
        },
        {
          "event": "otwórz",
          "before": "Zamknięty",
          "after": "Otwarty"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "House Studio · przykład własny",
      "verification": "demo"
    },
    {
      "id": "fuse",
      "category": "protection",
      "name": "Bezpiecznik",
      "description": "Symboliczne stany aparatu bez obliczeń zabezpieczeń.",
      "geometry": {
        "sizeMm": [
          36,
          85,
          70
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M12 1v5m-4 0h8v12H8zM12 18v5M10 15l4-6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Otwarty",
        "Zamknięty",
        "Zadziałał"
      ],
      "transitions": [
        {
          "event": "zamknij",
          "before": "Otwarty",
          "after": "Zamknięty"
        },
        {
          "event": "zadziałanie",
          "before": "Zamknięty",
          "after": "Zadziałał"
        },
        {
          "event": "reset",
          "before": "Zadziałał",
          "after": "Otwarty"
        },
        {
          "event": "otwórz",
          "before": "Zamknięty",
          "after": "Otwarty"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "House Studio · przykład własny",
      "verification": "demo"
    },
    {
      "id": "spot",
      "category": "light",
      "name": "Oprawa punktowa",
      "description": "Źródło światła powiązane z grupą sterowania w modelu.",
      "geometry": {
        "sizeMm": [
          90,
          130,
          90
        ]
      },
      "model3d": {
        "primitive": "cylinder"
      },
      "symbol2d": "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 6l12 12M6 18 18 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Włączony"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Włączony"
        },
        {
          "event": "zmień",
          "before": "Włączony",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 07–08",
      "verification": "demo"
    },
    {
      "id": "track",
      "category": "light",
      "name": "Reflektor szynowy",
      "description": "Źródło światła powiązane z grupą sterowania w modelu.",
      "geometry": {
        "sizeMm": [
          90,
          130,
          90
        ]
      },
      "model3d": {
        "primitive": "cylinder"
      },
      "symbol2d": "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 6l12 12M6 18 18 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Włączony"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Włączony"
        },
        {
          "event": "zmień",
          "before": "Włączony",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 07–08",
      "verification": "demo"
    },
    {
      "id": "pendant",
      "category": "light",
      "name": "Lampa wisząca",
      "description": "Źródło światła powiązane z grupą sterowania w modelu.",
      "geometry": {
        "sizeMm": [
          90,
          130,
          90
        ]
      },
      "model3d": {
        "primitive": "cylinder"
      },
      "symbol2d": "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 6l12 12M6 18 18 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Włączony"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Włączony"
        },
        {
          "event": "zmień",
          "before": "Włączony",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 07–08",
      "verification": "demo"
    },
    {
      "id": "led",
      "category": "light",
      "name": "Taśma LED",
      "description": "Źródło światła powiązane z grupą sterowania w modelu.",
      "geometry": {
        "sizeMm": [
          500,
          6,
          12
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 6l12 12M6 18 18 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Włączony"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Włączony"
        },
        {
          "event": "zmień",
          "before": "Włączony",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 07–08",
      "verification": "demo"
    },
    {
      "id": "mirror",
      "category": "light",
      "name": "Oświetlenie lustra",
      "description": "Źródło światła powiązane z grupą sterowania w modelu.",
      "geometry": {
        "sizeMm": [
          90,
          130,
          90
        ]
      },
      "model3d": {
        "primitive": "cylinder"
      },
      "symbol2d": "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 6l12 12M6 18 18 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Włączony"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Włączony"
        },
        {
          "event": "zmień",
          "before": "Włączony",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 07–08",
      "verification": "demo"
    },
    {
      "id": "sconce",
      "category": "light",
      "name": "Kinkiet",
      "description": "Źródło światła powiązane z grupą sterowania w modelu.",
      "geometry": {
        "sizeMm": [
          90,
          130,
          90
        ]
      },
      "model3d": {
        "primitive": "cylinder"
      },
      "symbol2d": "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 6l12 12M6 18 18 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Włączony"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Włączony"
        },
        {
          "event": "zmień",
          "before": "Włączony",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 07–08",
      "verification": "demo"
    },
    {
      "id": "table",
      "category": "light",
      "name": "Lampa stołowa",
      "description": "Źródło światła powiązane z grupą sterowania w modelu.",
      "geometry": {
        "sizeMm": [
          90,
          130,
          90
        ]
      },
      "model3d": {
        "primitive": "cylinder"
      },
      "symbol2d": "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 6l12 12M6 18 18 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Włączony"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Włączony"
        },
        {
          "event": "zmień",
          "before": "Włączony",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 07–08",
      "verification": "demo"
    },
    {
      "id": "feed_washer",
      "category": "feed",
      "name": "Przyłącze · Pralka",
      "description": "Oznaczenie punktu zasilania w projekcie.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          16
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M2 12h17M14 6l6 6-6 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Nieustalone"
      ],
      "transitions": [],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "washer",
      "category": "load",
      "name": "Pralka",
      "description": "Urządzenie z modelu wyposażenia.",
      "geometry": {
        "sizeMm": [
          600,
          800,
          600
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M3 4h18v16H3zM7 15l3-6 4 6 3-6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Praca"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Praca"
        },
        {
          "event": "zmień",
          "before": "Praca",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · geometria wyposażenia",
      "verification": "demo"
    },
    {
      "id": "feed_dryer",
      "category": "feed",
      "name": "Przyłącze · Suszarka",
      "description": "Oznaczenie punktu zasilania w projekcie.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          16
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M2 12h17M14 6l6 6-6 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Nieustalone"
      ],
      "transitions": [],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "dryer",
      "category": "load",
      "name": "Suszarka",
      "description": "Urządzenie z modelu wyposażenia.",
      "geometry": {
        "sizeMm": [
          600,
          800,
          600
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M3 4h18v16H3zM7 15l3-6 4 6 3-6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Praca"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Praca"
        },
        {
          "event": "zmień",
          "before": "Praca",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · geometria wyposażenia",
      "verification": "demo"
    },
    {
      "id": "feed_fridge",
      "category": "feed",
      "name": "Przyłącze · Lodówka z zamrażarką",
      "description": "Oznaczenie punktu zasilania w projekcie.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          16
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M2 12h17M14 6l6 6-6 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Nieustalone"
      ],
      "transitions": [],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "fridge",
      "category": "load",
      "name": "Lodówka z zamrażarką",
      "description": "Urządzenie z modelu wyposażenia. Bryła przedstawia front zabudowy.",
      "geometry": {
        "sizeMm": [
          600,
          800,
          600
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M3 4h18v16H3zM7 15l3-6 4 6 3-6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Praca"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Praca"
        },
        {
          "event": "zmień",
          "before": "Praca",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · geometria wyposażenia",
      "verification": "demo"
    },
    {
      "id": "feed_oven",
      "category": "feed",
      "name": "Przyłącze · Piekarnik",
      "description": "Oznaczenie punktu zasilania w projekcie.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          16
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M2 12h17M14 6l6 6-6 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Nieustalone"
      ],
      "transitions": [],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "oven",
      "category": "load",
      "name": "Piekarnik",
      "description": "Urządzenie z modelu wyposażenia.",
      "geometry": {
        "sizeMm": [
          600,
          800,
          600
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M3 4h18v16H3zM7 15l3-6 4 6 3-6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Praca"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Praca"
        },
        {
          "event": "zmień",
          "before": "Praca",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · geometria wyposażenia",
      "verification": "demo"
    },
    {
      "id": "feed_microwave",
      "category": "feed",
      "name": "Przyłącze · Mikrofalówka",
      "description": "Oznaczenie punktu zasilania w projekcie.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          16
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M2 12h17M14 6l6 6-6 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Nieustalone"
      ],
      "transitions": [],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "microwave",
      "category": "load",
      "name": "Mikrofalówka",
      "description": "Urządzenie z modelu wyposażenia.",
      "geometry": {
        "sizeMm": [
          600,
          800,
          600
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M3 4h18v16H3zM7 15l3-6 4 6 3-6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Praca"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Praca"
        },
        {
          "event": "zmień",
          "before": "Praca",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · geometria wyposażenia",
      "verification": "demo"
    },
    {
      "id": "feed_hob",
      "category": "feed",
      "name": "Przyłącze · Płyta indukcyjna",
      "description": "Oznaczenie punktu zasilania w projekcie.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          16
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M2 12h17M14 6l6 6-6 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Nieustalone"
      ],
      "transitions": [],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "hob",
      "category": "load",
      "name": "Płyta indukcyjna",
      "description": "Urządzenie z modelu wyposażenia.",
      "geometry": {
        "sizeMm": [
          600,
          60,
          510
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M3 4h18v16H3zM7 15l3-6 4 6 3-6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Praca"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Praca"
        },
        {
          "event": "zmień",
          "before": "Praca",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · geometria wyposażenia",
      "verification": "demo"
    },
    {
      "id": "feed_hood",
      "category": "feed",
      "name": "Przyłącze · Okap",
      "description": "Oznaczenie punktu zasilania w projekcie.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          16
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M2 12h17M14 6l6 6-6 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Nieustalone"
      ],
      "transitions": [],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "hood",
      "category": "load",
      "name": "Okap",
      "description": "Urządzenie z modelu wyposażenia.",
      "geometry": {
        "sizeMm": [
          600,
          60,
          510
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M3 4h18v16H3zM7 15l3-6 4 6 3-6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Praca"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Praca"
        },
        {
          "event": "zmień",
          "before": "Praca",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · geometria wyposażenia",
      "verification": "demo"
    },
    {
      "id": "feed_dishwasher",
      "category": "feed",
      "name": "Przyłącze · Zmywarka",
      "description": "Oznaczenie punktu zasilania w projekcie.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          16
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M2 12h17M14 6l6 6-6 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Nieustalone"
      ],
      "transitions": [],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "dishwasher",
      "category": "load",
      "name": "Zmywarka",
      "description": "Urządzenie z modelu wyposażenia. Bryła przedstawia front zabudowy.",
      "geometry": {
        "sizeMm": [
          600,
          800,
          600
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M3 4h18v16H3zM7 15l3-6 4 6 3-6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Wyłączony",
        "Praca"
      ],
      "transitions": [
        {
          "event": "zmień",
          "before": "Wyłączony",
          "after": "Praca"
        },
        {
          "event": "zmień",
          "before": "Praca",
          "after": "Wyłączony"
        }
      ],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · geometria wyposażenia",
      "verification": "demo"
    },
    {
      "id": "feed_ac",
      "category": "feed",
      "name": "Przyłącze · Klimatyzacja",
      "description": "Oznaczenie punktu zasilania w projekcie.",
      "geometry": {
        "sizeMm": [
          70,
          70,
          16
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M2 12h17M14 6l6 6-6 6",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Nieustalone"
      ],
      "transitions": [],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 09–10",
      "verification": "demo"
    },
    {
      "id": "rail",
      "category": "accessory",
      "name": "Szyna oświetleniowa",
      "description": "Wspólny element opraw szynowych.",
      "geometry": {
        "sizeMm": [
          1000,
          30,
          30
        ]
      },
      "model3d": {
        "primitive": "box"
      },
      "symbol2d": "M5 5h14v14H5zM1 12h22M12 1v22",
      "terminals": [
        "A",
        "B"
      ],
      "ratings": {
        "voltageV": null,
        "currentA": null,
        "powerW": null
      },
      "states": [
        "Stały"
      ],
      "transitions": [],
      "manufacturer": null,
      "model": null,
      "unitPrice": null,
      "source": "Model domu V23 · rysunki 07–08",
      "verification": "demo"
    }
  ]
};
