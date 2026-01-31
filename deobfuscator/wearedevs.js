class WeAreDevsDeobfuscator {
    deobfuscate(code) {
        console.log('  [*] Applying WeAreDevs patterns...');
        
        // Multi-pass deobfuscation
        let previousCode = '';
        let iterations = 0;
        const maxIterations = 5;
        
        while (code !== previousCode && iterations < maxIterations) {
            previousCode = code;
            
            // 1. _G table obfuscation
            code = this.cleanGlobalTable(code);
            
            // 2. String.char arrays (multiple patterns)
            code = this.decodeCharArrays(code);
            
            // 3. Table.concat patterns
            code = this.simplifyTableConcat(code);
            
            // 4. Byte arrays
            code = this.decodeByteArrays(code);
            
            // 5. Character codes
            code = this.decodeCharCodes(code);
            
            // 6. Base64-like encoding
            code = this.decodeBase64Patterns(code);
            
            // 7. Hex encoding
            code = this.decodeHexStrings(code);
            
            // 8. Anti-tamper removal
            code = this.removeAntiTamper(code);
            
            // 9. Bytecode loader
            code = this.deobfuscateBytecode(code);
            
            // 10. HTTP wrappers
            code = this.cleanHttpWrappers(code);
            
            // 11. Function wrappers
            code = this.unwrapFunctions(code);
            
            iterations++;
            console.log(`    - Pass ${iterations} complete`);
        }
        
        console.log(`  [✓] WeAreDevs deobfuscation complete (${iterations} passes)`);
        return code;
    }

    cleanGlobalTable(code) {
        // _G["complicated_name"] -> complicated_name (if valid variable)
        code = code.replace(/_G\[(['"])([a-zA-Z_][a-zA-Z0-9_]*)\1\]/g, '$2');
        
        // getgenv()["name"] -> name
        code = code.replace(/getgenv\s*\(\s*\)\s*\[(['"])([a-zA-Z_][a-zA-Z0-9_]*)\1\]/g, '$2');
        
        // _G.name -> name (if safe)
        code = code.replace(/_G\.([a-zA-Z_][a-zA-Z0-9_]*)/g, '$1');
        
        // getfenv()[...] patterns
        code = code.replace(/getfenv\s*\(\s*\)\s*\[(['"])([^\1]+)\1\]/g, (match, quote, name) => {
            if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
                return name;
            }
            return `_G["${name}"]`;
        });
        
        return code;
    }

    decodeCharArrays(code) {
        // Pattern 1: {string.char(72), string.char(101), ...} -> "He..."
        code = code.replace(/\{(\s*string\.char\s*\(\s*\d+\s*\)\s*,?\s*)+\}/g, (match) => {
            const nums = match.match(/string\.char\s*\(\s*(\d+)\s*\)/g);
            if (nums && nums.length > 0) {
                const chars = nums.map(m => {
                    const num = m.match(/\d+/)[0];
                    const charCode = parseInt(num);
                    if (charCode >= 0 && charCode <= 255) {
                        return String.fromCharCode(charCode);
                    }
                    return '';
                });
                const str = chars.join('');
                // Escape quotes in the string
                const escaped = str.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
                return `"${escaped}"`;
            }
            return match;
        });
        
        // Pattern 2: string.char(65, 66, 67) -> "ABC"
        code = code.replace(/string\.char\s*\(\s*([\d\s,]+)\s*\)/g, (match, nums) => {
            const numArray = nums.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
            if (numArray.length > 0) {
                const chars = numArray.map(n => {
                    if (n >= 0 && n <= 255) {
                        return String.fromCharCode(n);
                    }
                    return '';
                });
                const str = chars.join('');
                const escaped = str.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
                return `"${escaped}"`;
            }
            return match;
        });
        
        // Pattern 3: Simple number arrays that are likely character codes
        code = code.replace(/\{\s*(\d+(?:\s*,\s*\d+){3,})\s*\}/g, (match, nums) => {
            const numArray = nums.split(',').map(n => parseInt(n.trim()));
            
            // Check if all numbers are in ASCII printable range
            if (numArray.every(n => n >= 32 && n <= 126)) {
                const str = numArray.map(n => String.fromCharCode(n)).join('');
                return `"${str}"`;
            }
            
            return match;
        });
        
        return code;
    }

    simplifyTableConcat(code) {
        // table.concat({"a", "b", "c"}, "") -> "abc"
        code = code.replace(/table\.concat\s*\(\s*\{([^}]+)\}\s*,\s*['"]['"]?\s*\)/g, (match, content) => {
            const parts = content.match(/['"]([^'"]*)['"]/g);
            if (parts) {
                const strings = parts.map(p => p.slice(1, -1));
                const combined = strings.join('');
                return `"${combined}"`;
            }
            return match;
        });
        
        // table.concat({...}, " ") -> "... ... ..."
        code = code.replace(/table\.concat\s*\(\s*\{([^}]+)\}\s*,\s*(['"])([^\2]*?)\2\s*\)/g, (match, content, q, sep) => {
            const parts = content.match(/['"]([^'"]*)['"]/g);
            if (parts) {
                const strings = parts.map(p => p.slice(1, -1));
                const combined = strings.join(sep);
                return `"${combined}"`;
            }
            return match;
        });
        
        // table.concat without separator
        code = code.replace(/table\.concat\s*\(\s*\{([^}]+)\}\s*\)/g, (match, content) => {
            const parts = content.match(/['"]([^'"]*)['"]/g);
            if (parts) {
                const strings = parts.map(p => p.slice(1, -1));
                const combined = strings.join('');
                return `"${combined}"`;
            }
            return match;
        });
        
        return code;
    }

    decodeByteArrays(code) {
        // Pattern: {65, 66, 67} where numbers are bytes
        code = code.replace(/\{(\d+(?:,\s*\d+)*)\}/g, (match, nums) => {
            const numArray = nums.split(',').map(n => parseInt(n.trim()));
            
            // Only decode if it looks like a string (most chars in printable range)
            const printableCount = numArray.filter(n => n >= 32 && n <= 126).length;
            if (printableCount / numArray.length > 0.7 && numArray.length > 2) {
                const str = numArray.map(n => String.fromCharCode(n)).join('');
                const escaped = str.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
                return `"${escaped}"`;
            }
            
            return match;
        });
        
        return code;
    }

    decodeCharCodes(code) {
        // Pattern: "\99\111\100\101" -> "code"
        code = code.replace(/["']((?:\\[0-9]{1,3})+)['"]/g, (match, escaped) => {
            const codes = escaped.match(/\\([0-9]{1,3})/g);
            if (codes) {
                const chars = codes.map(c => {
                    const num = parseInt(c.substring(1));
                    if (num >= 0 && num <= 255) {
                        return String.fromCharCode(num);
                    }
                    return '';
                });
                const str = chars.join('');
                const reescaped = str.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
                return `"${reescaped}"`;
            }
            return match;
        });
        
        return code;
    }

    decodeBase64Patterns(code) {
        // Look for base64-like patterns (not actual base64, but similar encoding)
        // This is a simplified version - real base64 decoding would need a proper decoder
        
        // Pattern: Long strings with specific character sets that might be encoded
        const base64Chars = /^[A-Za-z0-9+\/]+=*$/;
        
        code = code.replace(/["']([A-Za-z0-9+\/]{40,}={0,2})["']/g, (match, encoded) => {
            if (base64Chars.test(encoded)) {
                // Mark as potentially encoded, but don't decode without proper base64 decoder
                return `"[BASE64:${encoded.length}chars]"`;
            }
            return match;
        });
        
        return code;
    }

    decodeHexStrings(code) {
        // Pattern: "\x48\x65\x6C\x6C\x6F" -> "Hello"
        code = code.replace(/["']((?:\\x[0-9a-fA-F]{2})+)['"]/g, (match, hex) => {
            const hexCodes = hex.match(/\\x([0-9a-fA-F]{2})/g);
            if (hexCodes) {
                const chars = hexCodes.map(h => {
                    const num = parseInt(h.substring(2), 16);
                    return String.fromCharCode(num);
                });
                const str = chars.join('');
                const escaped = str.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
                return `"${escaped}"`;
            }
            return match;
        });
        
        // Pattern: 0x48, 0x65, 0x6C -> H, e, l
        code = code.replace(/\{(0x[0-9a-fA-F]+(?:,\s*0x[0-9a-fA-F]+)*)\}/g, (match, hex) => {
            const hexArray = hex.split(',').map(h => h.trim());
            const chars = hexArray.map(h => {
                const num = parseInt(h, 16);
                if (num >= 0 && num <= 255) {
                    return String.fromCharCode(num);
                }
                return '';
            });
            
            // Only decode if it looks like a string
            if (chars.length > 2) {
                const str = chars.join('');
                return `"${str}"`;
            }
            
            return match;
        });
        
        return code;
    }

    removeAntiTamper(code) {
        // debug.sethook patterns
        code = code.replace(/debug\.sethook\s*\([^)]+\)/g, '-- [Anti-tamper removed]');
        
        // Checksum validation
        code = code.replace(/if\s+[^t]+then\s+error\s*\(\s*['"]Tampered['"]/gi, "if false then error('Tampered'");
        code = code.replace(/assert\s*\(\s*[^,]+,\s*['"]Tampered['"]/gi, "assert(true, 'Tampered'");
        
        // Script signature checks
        code = code.replace(/assert\s*\(\s*game:GetService\s*\(\s*['"]HttpService['"]\s*\):JSONDecode[^)]+\)/g, '-- [Signature check removed]');
        
        // Integrity checks
        code = code.replace(/if\s+.*?checksum.*?then.*?error/gi, '-- [Checksum removed]');
        
        return code;
    }

    deobfuscateBytecode(code) {
        // Bytecode loader pattern: loadstring("\27LuaQ\0\1\4...")()
        const bytecodePattern = /loadstring\s*\(\s*["']\\27LuaQ[^"']*["']\s*\)\s*\(\s*\)/g;
        
        if (bytecodePattern.test(code)) {
            console.log('    [!] Bytecode detected (cannot fully decode without VM)');
            code = code.replace(bytecodePattern, '-- [Bytecode removed - use external decompiler]');
        }
        
        // Also handle encoded bytecode
        code = code.replace(/loadstring\s*\(\s*game:HttpGet\s*\([^)]+\)\s*\)\s*\(\s*\)/g, '-- [Remote bytecode - URL in comment]');
        
        return code;
    }

    cleanHttpWrappers(code) {
        // game:HttpGet wrapper
        code = code.replace(/loadstring\s*\(\s*game:HttpGet\s*\(\s*(['"])([^'"]+)\1[^)]*\)\s*\)/g, (match, quote, url) => {
            return `-- [Remote script: ${url}]`;
        });
        
        // syn.request wrapper
        code = code.replace(/loadstring\s*\(\s*syn\.request\s*\([^)]+\)\.Body\s*\)/g, '-- [Remote script via syn.request]');
        
        // http.request wrapper
        code = code.replace(/loadstring\s*\(\s*http\.request\s*\([^)]+\)\s*\)/g, '-- [Remote script via http.request]');
        
        return code;
    }

    unwrapFunctions(code) {
        // (function() return value end)() -> value
        code = code.replace(/\(function\s*\(\s*\)\s*return\s+([^e][^\n]+?)\s+end\)\s*\(\s*\)/g, '$1');
        
        // local x = (function() return y end)() -> local x = y
        code = code.replace(/local\s+(\w+)\s*=\s*\(function\s*\(\s*\)\s*return\s+([^\n]+?)\s+end\)\s*\(\s*\)/g, 'local $1 = $2');
        
        // Wrapper functions that just return a value
        code = code.replace(/function\s+(\w+)\s*\(\s*\)\s*return\s+([^\n]+?)\s*end/g, (match, name, value) => {
            // Replace calls to this function with the value
            const regex = new RegExp(`${name}\\s*\\(\\s*\\)`, 'g');
            code = code.replace(regex, value);
            return `-- [Function ${name} inlined]`;
        });
        
        return code;
    }
}

module.exports = WeAreDevsDeobfuscator;