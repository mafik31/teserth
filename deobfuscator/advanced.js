/**
 * Advanced Deobfuscator - Enhanced Pattern Recognition
 * Handles complex obfuscation patterns from WeAreDevs, Moonsec, Prometheus
 * Version: 3.0 - Significantly Improved
 */

class AdvancedDeobfuscator {
    constructor() {
        this.stringTable = [];
        this.tableName = null;
        this.report = {
            stringDecoding: '⚠️ Pending',
            controlFlow: '⚠️ Pending',
            junkRemoval: '⚠️ Pending',
            constants: '⚠️ Pending',
            beautify: '⚠️ Pending',
            vmExtraction: '⚠️ Pending'
        };
    }

    process(code, detectedObfuscators = []) {
        console.log('  [*] Advanced processing starting...');
        
        let transformCount = 0;
        
        // 1. Extract string tables
        const stringResult = this.extractStringTable(code);
        if (stringResult !== code) {
            code = stringResult;
            transformCount++;
            this.report.stringDecoding = '✅ Applied';
        }
        
        // 2. Simplify control flow
        const controlResult = this.simplifyControlFlow(code);
        if (controlResult !== code) {
            code = controlResult;
            transformCount++;
            this.report.controlFlow = '✅ Applied';
        }
        
        // 3. Remove junk code
        const junkResult = this.removeJunkCode(code);
        if (junkResult !== code) {
            code = junkResult;
            transformCount++;
            this.report.junkRemoval = '✅ Applied';
        }
        
        // 4. Fold constants
        const constantResult = this.foldConstants(code);
        if (constantResult !== code) {
            code = constantResult;
            transformCount++;
            this.report.constants = '✅ Applied';
        }
        
        // 5. Inline simple variables
        code = this.inlineSimpleVariables(code);
        
        // 6. Remove dead code
        code = this.removeDeadCode(code);
        
        // 7. Simplify expressions
        code = this.simplifyExpressions(code);
        
        console.log(`  [✓] Advanced processing complete (${transformCount} transformations)`);
        return code;
    }

    // ============================================
    // STRING TABLE EXTRACTION
    // ============================================
    extractStringTable(code) {
        console.log('    - Extracting string tables...');
        
        const tables = this.findStringTables(code);
        if (tables.length === 0) {
            this.report.stringDecoding = '⚠️ No tables found';
            return code;
        }
        
        // Sort by size (largest first)
        tables.sort((a, b) => b.strings.length - a.strings.length);
        
        let replacements = 0;
        for (const table of tables) {
            const replaced = this.replaceTableReferences(code, table);
            if (replaced !== code) {
                code = replaced;
                replacements++;
                console.log(`    - Replaced ${table.name} (${table.strings.length} strings)`);
            }
        }
        
        if (replacements > 0) {
            this.report.stringDecoding = `✅ ${replacements} tables`;
        }
        
        return code;
    }

    findStringTables(code) {
        const tables = [];
        const tablePattern = /local\s+([a-zA-Z_]\w*)\s*=\s*\{([^}]*(?:\{[^}]*\}[^}]*)*)\}/g;
        let match;
        
        while ((match = tablePattern.exec(code)) !== null) {
            const name = match[1];
            const content = match[2];
            
            // Extract string literals from table
            const stringMatches = content.match(/['"]([^'"]*)['"]/g);
            if (stringMatches && stringMatches.length > 5) {
                const strings = stringMatches.map(s => s.slice(1, -1));
                tables.push({
                    name: name,
                    strings: strings,
                    fullMatch: match[0],
                    index: match.index
                });
            }
        }
        
        return tables;
    }

    replaceTableReferences(code, table) {
        const name = table.name;
        const strings = table.strings;
        
        // Pattern 1: tableName[index] where index is a number
        code = code.replace(new RegExp(`${name}\\[(\\d+)\\]`, 'g'), (match, index) => {
            const idx = parseInt(index) - 1; // Lua is 1-indexed
            if (idx >= 0 && idx < strings.length) {
                return `"${this.escapeString(strings[idx])}"`;
            }
            return match;
        });
        
        // Pattern 2: tableName[variable] - harder to resolve
        // We'll try to track variable values
        const varPattern = new RegExp(`local\\s+(\\w+)\\s*=\\s*(\\d+)`, 'g');
        const variables = {};
        let varMatch;
        
        while ((varMatch = varPattern.exec(code)) !== null) {
            variables[varMatch[1]] = parseInt(varMatch[2]);
        }
        
        // Replace variable-based access
        for (const [varName, value] of Object.entries(variables)) {
            const idx = value - 1;
            if (idx >= 0 && idx < strings.length) {
                const pattern = new RegExp(`${name}\\[${varName}\\]`, 'g');
                code = code.replace(pattern, `"${this.escapeString(strings[idx])}"`);
            }
        }
        
        // Remove the table definition if we successfully replaced references
        if (code.includes(`"${this.escapeString(strings[0])}"`)) {
            code = code.replace(table.fullMatch, `-- [String table ${name} extracted]`);
        }
        
        return code;
    }

    // ============================================
    // CONTROL FLOW SIMPLIFICATION
    // ============================================
    simplifyControlFlow(code) {
        console.log('    - Simplifying control flow...');
        
        let changed = true;
        let iterations = 0;
        
        while (changed && iterations < 10) {
            iterations++;
            const before = code;
            
            // Remove state machine patterns
            code = this.flattenStateMachine(code);
            
            // Simplify redundant conditions
            code = code.replace(/if\s+true\s+then/g, 'do');
            code = code.replace(/if\s+false\s+then[\s\S]*?end/g, '');
            code = code.replace(/while\s+false\s+do[\s\S]*?end/g, '');
            
            // Remove unnecessary do...end blocks
            code = code.replace(/do\s*end/g, '');
            
            // Simplify nested conditions
            code = code.replace(/if\s+(.+?)\s+then\s+if\s+(.+?)\s+then/g, 'if ($1) and ($2) then');
            
            changed = (code !== before);
        }
        
        if (iterations > 1) {
            this.report.controlFlow = `✅ ${iterations} passes`;
        }
        
        return code;
    }

    flattenStateMachine(code) {
        // Pattern: while true do if state == 1 then ... state = 2 elseif state == 2 then ... end end
        const statePattern = /while\s+true\s+do\s+if\s+(\w+)\s*==\s*\d+/g;
        
        if (statePattern.test(code)) {
            console.log('    - State machine detected, flattening...');
            
            // Remove state variable assignments
            code = code.replace(/(\w+)\s*=\s*\d+\s*;?\s*$/gm, '');
            
            // Replace state checks with simple flow
            code = code.replace(/while\s+true\s+do\s+if\s+(\w+)\s*==\s*\d+/g, 'do');
            code = code.replace(/elseif\s+(\w+)\s*==\s*\d+\s+then/g, '');
            
            this.report.controlFlow = '✅ State machine flattened';
        }
        
        return code;
    }

    // ============================================
    // JUNK CODE REMOVAL
    // ============================================
    removeJunkCode(code) {
        console.log('    - Removing junk code...');
        
        let removed = 0;
        
        // Remove empty functions
        const emptyFuncPattern = /local\s+function\s+\w+\s*\(\s*\)\s*end/g;
        const emptyFuncs = code.match(emptyFuncPattern);
        if (emptyFuncs) {
            code = code.replace(emptyFuncPattern, '');
            removed += emptyFuncs.length;
        }
        
        // Remove no-op assignments
        code = code.replace(/local\s+\w+\s*=\s*nil\s*;?/g, '');
        code = code.replace(/local\s+\w+\s*=\s*\w+\s*;\s*\w+\s*=\s*nil/g, '');
        
        // Remove unreachable code after return
        code = code.replace(/return[\s\S]*?\n([\s\S]*?)(?=\nend|\nfunction|\n$)/g, (match, deadCode) => {
            if (deadCode.trim().length > 0) {
                removed++;
            }
            return 'return\n';
        });
        
        // Remove duplicate local declarations
        code = code.replace(/(local\s+(\w+)[^\n]*\n)[\s\S]*?\1/g, '$1');
        
        if (removed > 0) {
            this.report.junkRemoval = `✅ ${removed} items`;
        }
        
        return code;
    }

    // ============================================
    // CONSTANT FOLDING
    // ============================================
    foldConstants(code) {
        console.log('    - Folding constants...');
        
        let folds = 0;
        
        // Arithmetic operations
        const operations = [
            { pattern: /(\d+)\s*\+\s*(\d+)/g, op: (a, b) => a + b },
            { pattern: /(\d+)\s*-\s*(\d+)/g, op: (a, b) => a - b },
            { pattern: /(\d+)\s*\*\s*(\d+)/g, op: (a, b) => a * b },
            { pattern: /(\d+)\s*\/\s*(\d+)/g, op: (a, b) => Math.floor(a / b) },
            { pattern: /(\d+)\s*%\s*(\d+)/g, op: (a, b) => a % b }
        ];
        
        for (const { pattern, op } of operations) {
            code = code.replace(pattern, (match, a, b) => {
                try {
                    const result = op(parseInt(a), parseInt(b));
                    folds++;
                    return String(result);
                } catch (e) {
                    return match;
                }
            });
        }
        
        // Boolean operations
        code = code.replace(/true\s+and\s+true/g, 'true');
        code = code.replace(/false\s+or\s+false/g, 'false');
        code = code.replace(/not\s+false/g, 'true');
        code = code.replace(/not\s+true/g, 'false');
        code = code.replace(/true\s+and\s+(\w+)/g, '$1');
        code = code.replace(/false\s+or\s+(\w+)/g, '$1');
        
        // String concatenation
        code = code.replace(/(['"])([^\1]*?)\1\s*\.\.\s*(['"])([^\3]*?)\3/g, '"$2$4"');
        
        if (folds > 0) {
            this.report.constants = `✅ ${folds} folds`;
        }
        
        return code;
    }

    // ============================================
    // INLINE SIMPLE VARIABLES
    // ============================================
    inlineSimpleVariables(code) {
        console.log('    - Inlining simple variables...');
        
        // Find simple assignments: local x = value (where value is a literal)
        const assignments = new Map();
        const assignPattern = /local\s+(\w+)\s*=\s*([^;\n]+)/g;
        let match;
        
        while ((match = assignPattern.exec(code)) !== null) {
            const varName = match[1];
            const value = match[2].trim();
            
            // Only inline if value is a simple literal
            if (/^(\d+|true|false|nil|"[^"]*"|'[^']*')$/.test(value)) {
                assignments.set(varName, value);
            }
        }
        
        // Replace variable uses with their values
        for (const [varName, value] of assignments.entries()) {
            // Count uses
            const usePattern = new RegExp(`\\b${varName}\\b`, 'g');
            const uses = (code.match(usePattern) || []).length - 1; // -1 for declaration
            
            // Only inline if used 1-3 times
            if (uses > 0 && uses <= 3) {
                code = code.replace(new RegExp(`\\b${varName}\\b(?!\\s*=)`, 'g'), value);
                // Remove the declaration
                code = code.replace(new RegExp(`local\\s+${varName}\\s*=\\s*${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[;\n]?`, 'g'), '');
            }
        }
        
        return code;
    }

    // ============================================
    // REMOVE DEAD CODE
    // ============================================
    removeDeadCode(code) {
        // Remove code after return statements (within same scope)
        code = code.replace(/return[^\n]*\n([^\n]+)(?=\nend)/g, 'return\n');
        
        // Remove unreachable code after break
        code = code.replace(/break\n([^\n]+)(?=\nend)/g, 'break\n');
        
        return code;
    }

    // ============================================
    // SIMPLIFY EXPRESSIONS
    // ============================================
    simplifyExpressions(code) {
        // Double negation
        code = code.replace(/not\s+not\s+/g, '');
        
        // Redundant parentheses
        code = code.replace(/\(\s*(\w+)\s*\)/g, '$1');
        
        // x == true -> x
        code = code.replace(/(\w+)\s*==\s*true\b/g, '$1');
        
        // x == false -> not x
        code = code.replace(/(\w+)\s*==\s*false\b/g, 'not $1');
        
        return code;
    }

    // ============================================
    // HELPER FUNCTIONS
    // ============================================
    escapeString(str) {
        return str
            .replace(/\\/g, '\\\\')
            .replace(/"/g, '\\"')
            .replace(/\n/g, '\\n')
            .replace(/\r/g, '\\r')
            .replace(/\t/g, '\\t');
    }

    getReport() {
        return this.report;
    }
}

module.exports = AdvancedDeobfuscator;