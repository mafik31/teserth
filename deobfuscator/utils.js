/**
 * Advanced String Decoder for WeAreDevs/Prometheus Obfuscation
 * Supports: Hex, Octal, Decimal, XOR, Base64, Multi-layer, Table concat
 * Version: 2.0
 */

// ============================================
// RECURSIVE STRING DECODING
// ============================================
function decodeStrings(code, depth = 0, maxDepth = 10) {
    if (depth >= maxDepth) {
        console.log('  → Max recursion depth reached');
        return code;
    }

    console.log(`  → Pass ${depth + 1}: Starting string decoding...`);
    const initialCode = code;

    // Phase 1: Escape sequences (hex, octal, decimal)
    code = decodeEscapeSequences(code);

    // Phase 2: string.char patterns
    code = decodeStringChar(code);

    // Phase 3: Table concat with byte arrays
    code = decodeTableConcat(code);

    // Phase 4: Byte array to string.char conversion
    code = decodeByteArrays(code);

    // Phase 5: XOR encryption (all variants)
    code = decodeXOR(code);

    // Phase 6: Base64 (multiple patterns)
    code = decodeBase64Patterns(code);

    // Phase 7: String concatenation simplification
    code = simplifyStringConcat(code);

    // Phase 8: Inline string.char aliases
    code = inlineStringCharAliases(code);

    // Phase 9: Prometheus-specific patterns
    code = decodePrometheusPatterns(code);

    // Phase 10: WeAreDevs-specific patterns
    code = decodeWeAreDevsPatterns(code);

    // Phase 11: Clean up artifacts
    code = cleanupArtifacts(code);

    // Recursive call if changes were made
    if (code !== initialCode) {
        console.log(`  → Changes detected, recursing...`);
        return decodeStrings(code, depth + 1, maxDepth);
    }

    console.log(`  → String decoding complete (${depth + 1} passes)`);
    return code;
}

// ============================================
// PHASE 1: ESCAPE SEQUENCES (ENHANCED)
// ============================================
function decodeEscapeSequences(code) {
    let changed = true;
    let iterations = 0;

    while (changed && iterations < 50) {
        iterations++;
        const before = code;

        // Hex escapes: \xHH (most common in Prometheus)
        code = code.replace(/(["'])([^"']*?)\\x([0-9a-fA-F]{2})([^"']*?)\1/g, (match, quote, before, hex, after) => {
            const char = String.fromCharCode(parseInt(hex, 16));
            const escaped = escapeChar(char);
            return `${quote}${before}${escaped}${after}${quote}`;
        });

        // Decimal escapes: \DDD (Lua style - 1 to 3 digits)
        // \255, \32, \7 etc.
        code = code.replace(/(["'])([^"']*?)\\(\d{1,3})([^"']*?)\1/g, (match, quote, before, dec, after) => {
            const num = parseInt(dec, 10);
            if (num > 255) return match; // Invalid
            const char = String.fromCharCode(num);
            const escaped = escapeChar(char);
            return `${quote}${before}${escaped}${after}${quote}`;
        });

        // Unicode escapes: \u{HHHH} (Lua 5.3+)
        code = code.replace(/\\u\{([0-9a-fA-F]+)\}/g, (match, hex) => {
            const num = parseInt(hex, 16);
            if (num < 128) return String.fromCharCode(num);
            return match;
        });

        changed = (code !== before);
    }

    // Standard escapes (do once at end)
    code = code.replace(/\\n/g, '\n')
              .replace(/\\r/g, '\r')
              .replace(/\\t/g, '\t')
              .replace(/\\a/g, '\x07')
              .replace(/\\b/g, '\x08')
              .replace(/\\f/g, '\x0C')
              .replace(/\\v/g, '\x0B');

    return code;
}

function escapeChar(char) {
    const code = char.charCodeAt(0);
    
    // Keep printable ASCII as-is (except special chars)
    if (code >= 32 && code <= 126) {
        if (char === '\\') return '\\\\';
        if (char === '"') return '\\"';
        if (char === "'") return "\\'";
        return char;
    }
    
    // Non-printable: use \xHH
    return '\\x' + code.toString(16).padStart(2, '0');
}

// ============================================
// PHASE 2: STRING.CHAR PATTERNS (ENHANCED)
// ============================================
function decodeStringChar(code) {
    // Pattern 1: string.char(72, 101, 108, 108, 111)
    code = code.replace(/string\.char\s*\(\s*([0-9,\s]+)\s*\)/g, (match, nums) => {
        try {
            const chars = nums.split(',')
                .map(n => n.trim())
                .filter(n => n && !isNaN(n))
                .map(n => String.fromCharCode(parseInt(n)));
            if (chars.length === 0) return match;
            return `"${escapeString(chars.join(''))}"`;
        } catch (e) {
            return match;
        }
    });

    // Pattern 2: string.char with expressions (72+1, 101-1, etc.)
    code = code.replace(/string\.char\s*\(\s*([0-9+\-*\s,]+)\s*\)/g, (match, expr) => {
        try {
            const parts = expr.split(',');
            const chars = parts.map(p => {
                const trimmed = p.trim();
                // Simple math: 72+1, 100-5, etc.
                if (/^[\d\s+\-*]+$/.test(trimmed)) {
                    // Safe eval for simple math
                    const result = Function(`return ${trimmed}`)();
                    return String.fromCharCode(result);
                }
                return null;
            }).filter(c => c !== null);
            
            if (chars.length === parts.length) {
                return `"${escapeString(chars.join(''))}"`;
            }
        } catch (e) {}
        return match;
    });

    // Pattern 3: string.byte("A") -> 65
    code = code.replace(/string\.byte\s*\(\s*["'](.?)["']\s*(?:,\s*\d+\s*)?\)/g, (match, char) => {
        if (char) return String(char.charCodeAt(0));
        return match;
    });

    // Pattern 4: ("str"):byte(1) -> number
    code = code.replace(/\(\s*["'](.+?)["']\s*\)\s*:\s*byte\s*\(\s*(\d+)\s*\)/g, (match, str, pos) => {
        try {
            const index = parseInt(pos) - 1; // Lua is 1-indexed
            if (index >= 0 && index < str.length) {
                return String(str.charCodeAt(index));
            }
        } catch (e) {}
        return match;
    });

    // Pattern 5: string["char"](...)
    code = code.replace(/string\s*\[\s*["']char["']\s*\]\s*\(\s*([0-9,\s]+)\s*\)/g, (match, nums) => {
        try {
            const chars = nums.split(',')
                .map(n => n.trim())
                .filter(n => n && !isNaN(n))
                .map(n => String.fromCharCode(parseInt(n)));
            if (chars.length === 0) return match;
            return `"${escapeString(chars.join(''))}"`;
        } catch (e) {
            return match;
        }
    });

    return code;
}

// ============================================
// PHASE 3: TABLE.CONCAT (ENHANCED)
// ============================================
function decodeTableConcat(code) {
    // Pattern 1: table.concat({"a", "b", "c"})
    code = code.replace(/table\.concat\s*\(\s*\{([^}]+)\}\s*\)/g, (match, content) => {
        try {
            const strings = extractStringsFromTable(content);
            if (strings.length > 0) {
                return `"${escapeString(strings.join(''))}"`;
            }
        } catch (e) {}
        return match;
    });

    // Pattern 2: table.concat({...}, "sep")
    code = code.replace(/table\.concat\s*\(\s*\{([^}]+)\}\s*,\s*["']([^"']*)["']\s*\)/g, (match, content, sep) => {
        try {
            const strings = extractStringsFromTable(content);
            if (strings.length > 0) {
                return `"${escapeString(strings.join(sep))}"`;
            }
        } catch (e) {}
        return match;
    });

    // Pattern 3: table.concat with byte array conversion
    // table.concat({string.char(72), string.char(101)})
    code = code.replace(/table\.concat\s*\(\s*\{([^}]*string\.char[^}]*)\}\s*(?:,\s*["'][^"']*["'])?\s*\)/g, (match, content) => {
        try {
            const charMatches = [...content.matchAll(/string\.char\s*\(\s*(\d+)\s*\)/g)];
            if (charMatches.length > 0) {
                const chars = charMatches.map(m => String.fromCharCode(parseInt(m[1])));
                return `"${escapeString(chars.join(''))}"`;
            }
        } catch (e) {}
        return match;
    });

    return code;
}

function extractStringsFromTable(content) {
    const strings = [];
    
    // Match both single and double quoted strings
    const regex = /["']([^"'\\]*(?:\\.[^"'\\]*)*)["']/g;
    let match;
    
    while ((match = regex.exec(content)) !== null) {
        strings.push(match[1]);
    }
    
    return strings;
}

// ============================================
// PHASE 4: BYTE ARRAYS (ENHANCED)
// ============================================
function decodeByteArrays(code) {
    // Pattern 1: Direct byte array {72, 101, 108, 108, 111}
    // Only convert if it looks like ASCII string (printable chars)
    code = code.replace(/\{\s*(\d+(?:\s*,\s*\d+){2,})\s*\}/g, (match, nums) => {
        try {
            const numbers = nums.split(',').map(n => parseInt(n.trim()));
            
            // Check if likely a string (mostly printable ASCII)
            const printableCount = numbers.filter(n => n >= 32 && n <= 126).length;
            const ratio = printableCount / numbers.length;
            
            if (ratio >= 0.8 && numbers.every(n => n >= 0 && n <= 255)) {
                const str = numbers.map(n => String.fromCharCode(n)).join('');
                return `"${escapeString(str)}"`;
            }
        } catch (e) {}
        return match;
    });

    // Pattern 2: table with string.char calls
    code = code.replace(/\{\s*([^}]*string\.char\s*\(\s*\d+\s*\)[^}]*)\s*\}/g, (match, content) => {
        try {
            const charMatches = [...content.matchAll(/string\.char\s*\(\s*(\d+)\s*\)/g)];
            if (charMatches.length >= 2) {
                const chars = charMatches.map(m => String.fromCharCode(parseInt(m[1])));
                return `"${escapeString(chars.join(''))}"`;
            }
        } catch (e) {}
        return match;
    });

    // Pattern 3: Byte array with loop construction
    // local t = {}; for i,v in ipairs({72,101,108}) do t[i] = string.char(v) end
    code = code.replace(
        /local\s+(\w+)\s*=\s*\{\s*\}\s*;?\s*for\s+\w+\s*,\s*(\w+)\s+in\s+ipairs\s*\(\s*\{([0-9,\s]+)\}\s*\)\s*do\s+\1\s*\[\s*\w+\s*\]\s*=\s*string\.char\s*\(\s*\2\s*\)\s*end/g,
        (match, varName, iterVar, nums) => {
            try {
                const numbers = nums.split(',').map(n => parseInt(n.trim()));
                if (numbers.every(n => n >= 0 && n <= 255)) {
                    const str = numbers.map(n => String.fromCharCode(n)).join('');
                    return `local ${varName} = "${escapeString(str)}"`;
                }
            } catch (e) {}
            return match;
        }
    );

    return code;
}

// ============================================
// PHASE 5: XOR DECRYPTION (ENHANCED)
// ============================================
function decodeXOR(code) {
    // Pattern 1: Lua 5.3+ bitwise XOR operator: a ~ b
    code = code.replace(/(\d+)\s*~\s*(\d+)/g, (match, a, b) => {
        try {
            return String(parseInt(a) ^ parseInt(b));
        } catch (e) {
            return match;
        }
    });

    // Pattern 2: bit.bxor(a, b)
    code = code.replace(/bit\.bxor\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, (match, a, b) => {
        try {
            return String(parseInt(a) ^ parseInt(b));
        } catch (e) {
            return match;
        }
    });

    // Pattern 3: bit32.bxor(a, b)
    code = code.replace(/bit32\.bxor\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, (match, a, b) => {
        try {
            return String(parseInt(a) ^ parseInt(b));
        } catch (e) {
            return match;
        }
    });

    // Pattern 4: Multiple XOR in string.char
    // string.char(72 ~ 5, 101 ~ 5, 108 ~ 5)
    code = code.replace(/string\.char\s*\(([^)]+~[^)]+)\)/g, (match, content) => {
        try {
            const parts = content.split(',');
            const chars = parts.map(p => {
                const xorMatch = p.trim().match(/(\d+)\s*~\s*(\d+)/);
                if (xorMatch) {
                    return String.fromCharCode(parseInt(xorMatch[1]) ^ parseInt(xorMatch[2]));
                }
                const numMatch = p.trim().match(/^(\d+)$/);
                if (numMatch) {
                    return String.fromCharCode(parseInt(numMatch[1]));
                }
                return null;
            }).filter(c => c !== null);
            
            if (chars.length === parts.length) {
                return `"${escapeString(chars.join(''))}"`;
            }
        } catch (e) {}
        return match;
    });

    // Pattern 5: XOR with key from variable (detect and decode)
    code = decodeXORWithKey(code);

    // Pattern 6: XOR loops
    code = decodeXORLoops(code);

    return code;
}

function decodeXORWithKey(code) {
    // Find XOR key definitions: local key = 42
    const keyPattern = /local\s+(\w+)\s*=\s*(\d+)\s*(?:--|;|$)/gm;
    const keys = {};
    let match;
    
    while ((match = keyPattern.exec(code)) !== null) {
        const val = parseInt(match[2]);
        if (val > 0 && val < 256) {
            keys[match[1]] = val;
        }
    }

    // Apply XOR with detected keys
    for (const [keyName, keyVal] of Object.entries(keys)) {
        // Pattern: string.char(byte ~ keyName)
        const regex = new RegExp(`(\\d+)\\s*~\\s*${keyName}\\b`, 'g');
        code = code.replace(regex, (match, num) => {
            return String(parseInt(num) ^ keyVal);
        });

        // Pattern: keyName ~ byte
        const regex2 = new RegExp(`${keyName}\\s*~\\s*(\\d+)`, 'g');
        code = code.replace(regex2, (match, num) => {
            return String(keyVal ^ parseInt(num));
        });
    }

    return code;
}

function decodeXORLoops(code) {
    // Pattern: XOR decryption loop
    // local str = "encrypted"; local result = ""; for i=1,#str do result = result .. string.char(str:byte(i) ~ key) end
    
    const loopPatterns = [
        // Pattern 1: Simple XOR loop with constant key
        /local\s+(\w+)\s*=\s*["']([^"']+)["']\s*[\n;]?\s*local\s+(\w+)\s*=\s*["']["']\s*[\n;]?\s*for\s+(\w+)\s*=\s*1\s*,\s*#\1\s+do\s+\3\s*=\s*\3\s*\.\.\s*string\.char\s*\(\s*\1\s*:\s*byte\s*\(\s*\4\s*\)\s*~\s*(\d+)\s*\)\s*end/g,
        
        // Pattern 2: XOR with variable key
        /local\s+(\w+)\s*=\s*["']([^"']+)["']\s*[\n;]?\s*local\s+(\w+)\s*=\s*(\d+)\s*[\n;]?\s*local\s+(\w+)\s*=\s*["']["']\s*[\n;]?\s*for\s+(\w+)\s*=\s*1\s*,\s*#\1\s+do\s+\5\s*=\s*\5\s*\.\.\s*string\.char\s*\(\s*\1\s*:\s*byte\s*\(\s*\6\s*\)\s*~\s*\3\s*\)\s*end/g
    ];

    // Pattern 1
    code = code.replace(loopPatterns[0], (match, strVar, encrypted, resultVar, iterVar, key) => {
        try {
            const keyNum = parseInt(key);
            const decrypted = encrypted.split('').map(c => 
                String.fromCharCode(c.charCodeAt(0) ^ keyNum)
            ).join('');
            console.log(`    [+] XOR loop decoded with key ${keyNum}`);
            return `local ${resultVar} = "${escapeString(decrypted)}"`;
        } catch (e) {
            return match;
        }
    });

    return code;
}

// ============================================
// PHASE 6: BASE64 PATTERNS (ENHANCED)
// ============================================
function decodeBase64Patterns(code) {
    // Detect custom base64 alphabet
    const alphabetMatch = code.match(/["']([A-Za-z0-9+/=]{64,65})["']/);
    let alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    
    if (alphabetMatch) {
        const potential = alphabetMatch[1];
        if (potential.length === 64 || potential.length === 65) {
            alphabet = potential.substring(0, 64);
            console.log('    [+] Custom base64 alphabet detected');
        }
    }

    // Pattern 1: Function call with base64 string
    // decode("SGVsbG8=") or _decode("SGVsbG8=")
    code = code.replace(/\b\w*[Dd]ecode\w*\s*\(\s*["']([A-Za-z0-9+/=]+)["']\s*\)/g, (match, b64) => {
        try {
            if (b64.length >= 4 && b64.length % 4 <= 1) {
                const decoded = decodeBase64(b64, alphabet);
                if (isPrintableString(decoded)) {
                    return `"${escapeString(decoded)}"`;
                }
            }
        } catch (e) {}
        return match;
    });

    // Pattern 2: Direct base64 in variable assignment (heuristic)
    // Only if it looks like meaningful text after decode
    code = code.replace(/=\s*["']([A-Za-z0-9+/]{20,}={0,2})["']/g, (match, b64) => {
        try {
            if (b64.length % 4 <= 1) {
                const decoded = decodeBase64(b64, alphabet);
                if (isPrintableString(decoded) && decoded.length > 5) {
                    console.log(`    [+] Base64 decoded: ${b64.substring(0, 20)}...`);
                    return `= "${escapeString(decoded)}"`;
                }
            }
        } catch (e) {}
        return match;
    });

    return code;
}

function decodeBase64(str, alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/') {
    let result = '';
    str = str.replace(/[^A-Za-z0-9+/=]/g, '');
    
    for (let i = 0; i < str.length; i += 4) {
        const enc1 = alphabet.indexOf(str[i]);
        const enc2 = alphabet.indexOf(str[i + 1]);
        const enc3 = str[i + 2] === '=' ? 64 : alphabet.indexOf(str[i + 2]);
        const enc4 = str[i + 3] === '=' ? 64 : alphabet.indexOf(str[i + 3]);
        
        if (enc1 === -1 || enc2 === -1) continue;
        
        const chr1 = (enc1 << 2) | (enc2 >> 4);
        const chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
        const chr3 = ((enc3 & 3) << 6) | enc4;
        
        result += String.fromCharCode(chr1);
        if (enc3 !== 64) result += String.fromCharCode(chr2);
        if (enc4 !== 64) result += String.fromCharCode(chr3);
    }
    
    return result;
}

function isPrintableString(str) {
    if (!str || str.length === 0) return false;
    
    let printable = 0;
    for (let i = 0; i < str.length; i++) {
        const code = str.charCodeAt(i);
        if ((code >= 32 && code <= 126) || code === 10 || code === 13 || code === 9) {
            printable++;
        }
    }
    
    return (printable / str.length) >= 0.85;
}

// ============================================
// PHASE 7: STRING CONCATENATION
// ============================================
function simplifyStringConcat(code) {
    let iterations = 0;
    let changed = true;
    
    while (changed && iterations < 100) {
        iterations++;
        const before = code;
        
        // "abc".."def" -> "abcdef"
        code = code.replace(/["']([^"'\\]*(?:\\.[^"'\\]*)*)["']\s*\.\.\s*["']([^"'\\]*(?:\\.[^"'\\]*)*)["']/g, 
            (match, s1, s2) => `"${s1}${s2}"`
        );
        
        // Handle mixed quotes: 'abc'.."def"
        code = code.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'\s*\.\.\s*"([^"\\]*(?:\\.[^"\\]*)*)"/g, 
            (match, s1, s2) => `"${s1}${s2}"`
        );
        
        code = code.replace(/"([^"\\]*(?:\\.[^"\\]*)*)"\s*\.\.\s*'([^'\\]*(?:\\.[^'\\]*)*)'/g, 
            (match, s1, s2) => `"${s1}${s2}"`
        );
        
        changed = (code !== before);
    }
    
    if (iterations > 1) {
        console.log(`    [+] Simplified ${iterations - 1} string concatenations`);
    }
    
    return code;
}

// ============================================
// PHASE 8: INLINE STRING.CHAR ALIASES
// ============================================
function inlineStringCharAliases(code) {
    const aliases = new Map();
    const lines = code.split('\n');
    const processedLines = [];
    
    // Find aliases: local _l = string.char OR local _l = string["char"]
    for (let line of lines) {
        const match = line.match(/^\s*local\s+(\w+)\s*=\s*string\.char\s*$/) ||
                     line.match(/^\s*local\s+(\w+)\s*=\s*string\s*\[\s*["']char["']\s*\]\s*$/);
        if (match) {
            aliases.set(match[1], 'string.char');
            console.log(`    [+] Found string.char alias: ${match[1]}`);
            continue;
        }
        
        // Also catch: local _byte = string.byte
        const byteMatch = line.match(/^\s*local\s+(\w+)\s*=\s*string\.byte\s*$/);
        if (byteMatch) {
            aliases.set(byteMatch[1], 'string.byte');
            continue;
        }
        
        processedLines.push(line);
    }
    
    code = processedLines.join('\n');
    
    // Replace alias calls
    for (const [alias, original] of aliases) {
        if (original === 'string.char') {
            const regex = new RegExp(`\\b${escapeRegex(alias)}\\s*\\(([0-9,\\s]+)\\)`, 'g');
            code = code.replace(regex, (match, args) => {
                try {
                    const chars = args.split(',')
                        .map(n => n.trim())
                        .filter(n => n && !isNaN(n))
                        .map(n => String.fromCharCode(parseInt(n)));
                    return `"${escapeString(chars.join(''))}"`;
                } catch (e) {
                    return match;
                }
            });
        }
    }
    
    return code;
}

function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ============================================
// PHASE 9: PROMETHEUS-SPECIFIC PATTERNS
// ============================================
function decodePrometheusPatterns(code) {
    // Prometheus uses specific obfuscation patterns
    
    // Pattern 1: Variable string table lookup
    // local L0 = {"str1", "str2", ...}; ... L0[1] ...
    const tablePattern = /local\s+(\w+)\s*=\s*\{([^}]+)\}/g;
    const stringTables = new Map();
    
    let match;
    while ((match = tablePattern.exec(code)) !== null) {
        const tableName = match[1];
        const content = match[2];
        const strings = extractStringsFromTable(content);
        
        if (strings.length > 3) {
            stringTables.set(tableName, strings);
        }
    }

    // Replace table lookups with actual strings
    for (const [tableName, strings] of stringTables) {
        // Pattern: tableName[index]
        const lookupRegex = new RegExp(`${escapeRegex(tableName)}\\s*\\[\\s*(\\d+)\\s*\\]`, 'g');
        code = code.replace(lookupRegex, (match, index) => {
            const idx = parseInt(index) - 1; // Lua is 1-indexed
            if (idx >= 0 && idx < strings.length) {
                return `"${escapeString(strings[idx])}"`;
            }
            return match;
        });
    }

    // Pattern 2: Prometheus function wrapper decode
    // (function() return "string" end)()
    code = code.replace(/\(\s*function\s*\(\s*\)\s*return\s*["']([^"']+)["']\s*end\s*\)\s*\(\s*\)/g, 
        (match, str) => `"${str}"`
    );

    // Pattern 3: Tonumber with base conversion
    // tonumber("FF", 16) -> 255
    code = code.replace(/tonumber\s*\(\s*["']([0-9A-Fa-f]+)["']\s*,\s*(\d+)\s*\)/g, (match, num, base) => {
        try {
            return String(parseInt(num, parseInt(base)));
        } catch (e) {
            return match;
        }
    });

    return code;
}

// ============================================
// PHASE 10: WEAREDEVS-SPECIFIC PATTERNS
// ============================================
function decodeWeAreDevsPatterns(code) {
    // WeAreDevs obfuscator specific patterns
    
    // Pattern 1: Multiple layer string wrapping
    // tostring(string.char(...))
    code = code.replace(/tostring\s*\(\s*"([^"]+)"\s*\)/g, '"$1"');
    
    // Pattern 2: String reverse then reverse back
    // string.reverse(string.reverse("text"))
    code = code.replace(/string\.reverse\s*\(\s*string\.reverse\s*\(\s*["']([^"']+)["']\s*\)\s*\)/g, '"$1"');
    
    // Pattern 3: Loadstring wrapping (extract string)
    // loadstring("return 'text'")() 
    code = code.replace(/loadstring\s*\(\s*["']return\s*['"]([^'"]+)['"]["']\s*\)\s*\(\s*\)/g, '"$1"');
    
    // Pattern 4: String.sub with full range
    // string.sub("text", 1, -1) or string.sub("text", 1)
    code = code.replace(/string\.sub\s*\(\s*["']([^"']+)["']\s*,\s*1\s*(?:,\s*-1\s*)?\)/g, '"$1"');
    
    // Pattern 5: String.gsub with no replacement effect
    // string.gsub("text", "", "")
    code = code.replace(/string\.gsub\s*\(\s*["']([^"']+)["']\s*,\s*["']["']\s*,\s*["']["']\s*\)/g, '"$1"');

    // Pattern 6: getfenv string hiding
    // getfenv()[string.char(112,114,105,110,116)]
    code = code.replace(/getfenv\s*\(\s*\)\s*\[\s*["']([^"']+)["']\s*\]/g, '$1');

    return code;
}

// ============================================
// PHASE 11: CLEANUP ARTIFACTS
// ============================================
function cleanupArtifacts(code) {
    // Remove empty string concatenations
    code = code.replace(/""\s*\.\.\s*/g, '');
    code = code.replace(/\s*\.\.\s*""/g, '');
    
    // Remove double parentheses
    code = code.replace(/\(\(([^()]+)\)\)/g, '($1)');
    
    // Clean up multiple semicolons
    code = code.replace(/;{2,}/g, ';');
    
    // Clean up multiple newlines
    code = code.replace(/\n{3,}/g, '\n\n');
    
    // Remove trailing whitespace
    code = code.split('\n').map(line => line.trimEnd()).join('\n');
    
    return code;
}

// ============================================
// HELPER: ESCAPE STRING FOR LUA
// ============================================
function escapeString(str) {
    let result = '';
    for (let i = 0; i < str.length; i++) {
        const char = str[i];
        const code = char.charCodeAt(0);
        
        if (char === '\\') result += '\\\\';
        else if (char === '"') result += '\\"';
        else if (char === '\n') result += '\\n';
        else if (char === '\r') result += '\\r';
        else if (char === '\t') result += '\\t';
        else if (code < 32 || code > 126) {
            result += '\\x' + code.toString(16).padStart(2, '0');
        }
        else result += char;
    }
    return result;
}

// ============================================
// BEAUTIFY CODE
// ============================================
function beautifyCode(code) {
    console.log('  → Variable renaming...');
    const varMap = {};
    let varCounter = 1;
    let funcCounter = 1;

    // Semantic renaming patterns
    const semanticPatterns = {
        'pcall': ['success', 'result'],
        'getrawmetatable': ['mt', 'metatable'],
        '__namecall': ['oldNamecall'],
        '__index': ['oldIndex'],
        '__newindex': ['oldNewindex'],
        'hookmetamethod': ['hook'],
        'getnamecallmethod': ['method']
    };

    // Apply semantic renaming first
    for (const [pattern, names] of Object.entries(semanticPatterns)) {
        if (code.includes(pattern)) {
            if (pattern === 'pcall') {
                code = code.replace(/local\s+(\w+)\s*,\s*(\w+)\s*=\s*pcall/g, (match, var1, var2) => {
                    varMap[var1] = 'success';
                    varMap[var2] = 'result';
                    return 'local success, result = pcall';
                });
            }
            else if (pattern === 'getrawmetatable') {
                code = code.replace(/local\s+(\w+)\s*=\s*getrawmetatable/g, (match, varName) => {
                    varMap[varName] = 'mt';
                    return 'local mt = getrawmetatable';
                });
            }
            else if (pattern.startsWith('__')) {
                const regex = new RegExp(`local\\s+(\\w+)\\s*=\\s*\\w+\\.${pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g');
                code = code.replace(regex, (match, varName) => {
                    varMap[varName] = names[0];
                    return match.replace(varName, names[0]);
                });
            }
        }
    }

    // Generic bad variable renaming
    const badPatterns = [
        /^[_lIOo0]+$/,           // _llIl, OOOO, etc.
        /^[a-z]{1,2}$/,          // Single/double letter vars
        /^_[a-z]$/,              // _a, _b, etc.
        /^L\d+_\d+$/,            // L0_1, L1_2 (Prometheus style)
        /^v\d+$/,                // v1, v2, etc.
    ];

    code = code.replace(/local\s+([_a-zA-Z][_a-zA-Z0-9]*)\s*=/g, (match, varName) => {
        if (Object.values(varMap).includes(varName)) {
            return match;
        }
        
        const isBad = badPatterns.some(pattern => pattern.test(varName));
        
        if (isBad && !varMap[varName]) {
            varMap[varName] = `var_${varCounter++}`;
        }
        
        return varMap[varName] ? `local ${varMap[varName]} =` : match;
    });

    // Function renaming
    code = code.replace(/local\s+function\s+([_a-zA-Z][_a-zA-Z0-9]*)\s*\(/g, (match, funcName) => {
        if (Object.values(varMap).includes(funcName)) {
            return match;
        }
        
        const isBad = badPatterns.some(pattern => pattern.test(funcName));
        
        if (isBad && !varMap[funcName]) {
            varMap[funcName] = `func_${funcCounter++}`;
        }
        
        return varMap[funcName] ? `local function ${varMap[funcName]}(` : match;
    });

    console.log('  → Replacing usages...');
    for (const [oldName, newName] of Object.entries(varMap)) {
        const regex = new RegExp(`\\b${escapeRegex(oldName)}\\b`, 'g');
        code = code.replace(regex, newName);
    }

    console.log(`  → Renamed ${Object.keys(varMap).length} variables`);
    console.log('  → Formatting indentation...');
    code = formatIndentation(code);

    return code;
}

function formatIndentation(code) {
    const lines = code.split('\n');
    const formatted = [];
    let indent = 0;

    for (let line of lines) {
        const trimmed = line.trim();
        
        if (!trimmed) {
            formatted.push('');
            continue;
        }

        // Decrease indent before these keywords
        if (/^(end|until|else|elseif)\b/.test(trimmed)) {
            indent = Math.max(0, indent - 1);
        }

        formatted.push('    '.repeat(indent) + trimmed);

        // Increase indent after these patterns
        if (/\b(then|do|repeat|else)\s*$/.test(trimmed) || 
            /^(local\s+)?function\s+\w+\s*\([^)]*\)\s*$/.test(trimmed) ||
            /function\s*\([^)]*\)\s*$/.test(trimmed)) {
            indent++;
        }
        
        // Handle single-line if/for/while
        if (/^(if|for|while)\b.*\bthen\b.*\bend\s*$/.test(trimmed) ||
            /^(for|while)\b.*\bdo\b.*\bend\s*$/.test(trimmed)) {
            // Don't change indent for single-line blocks
            indent = Math.max(0, indent);
        }

        // elseif doesn't decrease then increase
        if (/^elseif\b/.test(trimmed)) {
            indent++;
        }
    }

    return formatted.join('\n');
}

module.exports = { decodeStrings, beautifyCode };