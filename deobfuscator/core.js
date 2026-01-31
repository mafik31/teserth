const MoonsecDeobfuscator = require('./moonsec');
const WeAreDevsDeobfuscator = require('./wearedevs');
const AdvancedDeobfuscator = require('./advanced');
const { decodeStrings, beautifyCode, advancedStringDecode } = require('./utils');

class Deobfuscator {
    constructor() {
        this.moonsec = new MoonsecDeobfuscator();
        this.wearedevs = new WeAreDevsDeobfuscator();
        this.advanced = new AdvancedDeobfuscator();
        this.timeout = 60000; // 60 second timeout
        this.maxIterations = 5;
    }

    detectObfuscator(code) {
        const detections = [];
        const codeUpper = code.toUpperCase();

        // Moonsec detection
        if (code.includes('This file was protected with MoonSec') ||
            code.includes('MoonSec') ||
            /local\s+\w+\s*=\s*loadstring/.test(code)) {
            detections.push('Moonsec');
        }

        // WeAreDevs detection
        if (code.includes('https://wearedevs.net') ||
            code.includes('WeAreDevs') ||
            /local\s+\w+\s*=\s*\{["']\w+["']/.test(code)) {
            detections.push('WeAreDevs');
        }

        // Prometheus detection
        if (code.includes('Prometheus') || 
            code.includes('-- Obfuscated') ||
            /LUAOBFUSCATEST/.test(codeUpper)) {
            detections.push('Prometheus');
        }

        // IronBrew detection
        if (code.includes('IronBrew') || 
            /Instruction\s*=\s*Instruction/.test(code)) {
            detections.push('IronBrew');
        }

        // PSU detection
        if (code.includes('PSU') || /l_\d+_\d+/.test(code)) {
            detections.push('PSU');
        }

        // Generic obfuscation patterns
        if (detections.length === 0) {
            const stringCharCount = (code.match(/string\.char/g) || []).length;
            const base64Count = (code.match(/[A-Za-z0-9+\/]{40,}={0,2}/g) || []).length;
            const hexCount = (code.match(/\\x[0-9a-fA-F]{2}/g) || []).length;
            
            if (stringCharCount > 10 || base64Count > 3 || hexCount > 20) {
                detections.push('Generic');
            }
        }

        return detections.length > 0 ? detections : ['Unknown'];
    }

    analyzeComplexity(code) {
        let score = 0;
        const features = [];

        const stringChars = (code.match(/string\.char/g) || []).length;
        if (stringChars > 50) {
            score += 3;
            features.push('🔐 Heavy string encoding');
        } else if (stringChars > 10) {
            score += 1;
            features.push('🔐 String encoding');
        }

        if (code.includes('getfenv') || code.includes('setfenv')) {
            score += 3;
            features.push('🌐 Environment manipulation');
        }

        if (code.includes('loadstring')) {
            score += 2;
            features.push('⚡ Dynamic code loading');
        }

        const vmPatterns = code.match(/local\s+\w+\s*=\s*\{[^}]{100,}\}/g);
        if (vmPatterns && vmPatterns.length > 3) {
            score += 4;
            features.push('🤖 VM-based obfuscation');
        }

        if (/while\s+true\s+do.*if\s+\w+\s*==/.test(code)) {
            score += 3;
            features.push('🔄 Control flow flattening');
        }

        const hexEncoding = (code.match(/\\x[0-9a-fA-F]{2}/g) || []).length;
        if (hexEncoding > 100) {
            score += 2;
            features.push('🔢 Heavy hex encoding');
        }

        let level, recommendation;
        if (score <= 3) {
            level = '🟢 Düşük';
            recommendation = '✅ Tam deobfuscation mümkün';
        } else if (score <= 7) {
            level = '🟡 Orta';
            recommendation = '⚠️ İyi sonuç beklenir, bazı manuel düzeltme gerekebilir';
        } else if (score <= 12) {
            level = '🟠 Yüksek';
            recommendation = '⚠️ Kısmi deobfuscation, manuel analiz önerilir';
        } else {
            level = '🔴 Çok Yüksek';
            recommendation = '❌ VM-based, profesyonel araçlar gerekli';
        }

        return { score, level, features, recommendation };
    }

    async processWithTimeout(code) {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                reject(new Error('Deobfuscation timeout (60s)'));
            }, this.timeout);

            try {
                const result = this.processSafe(code);
                clearTimeout(timer);
                resolve(result);
            } catch (error) {
                clearTimeout(timer);
                reject(error);
            }
        });
    }

    processSafe(code) {
        console.log('\n╔═══════════════════════════════════════════╗');
        console.log('║   ADVANCED LUAU DEOBFUSCATOR v3.0        ║');
        console.log('╚═══════════════════════════════════════════╝\n');

        console.log('[1/12] 🔍 Detecting obfuscator...');
        const detectedObfuscators = this.detectObfuscator(code);
        console.log(`[✓] Detected: ${detectedObfuscators.join(', ')}`);

        console.log('\n[2/12] 🧹 Pre-processing...');
        code = this.preProcess(code);

        console.log('\n[3/12] 🔐 Multi-layer string decoding (Phase 1)...');
        let previousCode = code;
        for (let i = 0; i < this.maxIterations; i++) {
            code = advancedStringDecode(code);
            if (code === previousCode) break;
            previousCode = code;
            console.log(`  [*] Iteration ${i + 1} complete`);
        }

        console.log('\n[4/12] 🌙 Moonsec pattern extraction...');
        code = this.moonsec.deobfuscate(code);

        console.log('\n[5/12] 💻 WeAreDevs pattern extraction...');
        code = this.wearedevs.deobfuscate(code);

        console.log('\n[6/12] ⚡ Advanced deobfuscation...');
        code = this.advanced.process(code, detectedObfuscators);

        console.log('\n[7/12] 🔐 Multi-layer string decoding (Phase 2)...');
        previousCode = code;
        for (let i = 0; i < this.maxIterations; i++) {
            code = advancedStringDecode(code);
            if (code === previousCode) break;
            previousCode = code;
            console.log(`  [*] Iteration ${i + 1} complete`);
        }

        console.log('\n[8/12] 🔄 Control flow simplification...');
        code = this.simplifyControlFlow(code);

        console.log('\n[9/12] ⚙️ Constant folding...');
        code = this.foldConstants(code);

        console.log('\n[10/12] 🧹 Junk code removal...');
        code = this.removeJunkCode(code);

        console.log('\n[11/12] 🎨 Beautification...');
        code = beautifyCode(code);

        console.log('\n[12/12] ✨ Final cleanup...');
        code = this.finalCleanup(code);

        console.log('\n╔═══════════════════════════════════════════╗');
        console.log('║   DEOBFUSCATION COMPLETE!                ║');
        console.log('╚═══════════════════════════════════════════╝\n');

        return {
            code: code,
            detectedObfuscators: detectedObfuscators,
            report: this.getReport()
        };
    }

    preProcess(code) {
        // Remove BOM
        code = code.replace(/^\uFEFF/, '');
        
        // Normalize line endings
        code = code.replace(/\r\n/g, '\n');
        
        // Remove obfuscator comments
        code = code.replace(/--\[\[.*?https:\/\/wearedevs\.net.*?\]\]\s*/gs, '');
        code = code.replace(/--\[\[.*?MoonSec.*?\]\]\s*/gs, '');
        code = code.replace(/--\[\[.*?Prometheus.*?\]\]\s*/gs, '');
        
        // Remove trailing whitespace
        code = code.split('\n').map(line => line.trimEnd()).join('\n');
        
        return code;
    }

    simplifyControlFlow(code) {
        // Remove state machine patterns
        code = code.replace(/while\s+true\s+do\s+if\s+(\w+)\s*==\s*\d+\s+then/g, 'do');
        code = code.replace(/elseif\s+(\w+)\s*==\s*\d+\s+then/g, '');
        code = code.replace(/(\w+)\s*=\s*\d+\s*;?\s*$/gm, '');
        
        // Simplify redundant conditions
        code = code.replace(/if\s+true\s+then/g, 'do');
        code = code.replace(/if\s+false\s+then.*?end/gs, '');
        
        return code;
    }

    foldConstants(code) {
        // Fold arithmetic operations
        code = code.replace(/(\d+)\s*\+\s*(\d+)/g, (match, a, b) => {
            return String(parseInt(a) + parseInt(b));
        });
        
        code = code.replace(/(\d+)\s*-\s*(\d+)/g, (match, a, b) => {
            return String(parseInt(a) - parseInt(b));
        });
        
        code = code.replace(/(\d+)\s*\*\s*(\d+)/g, (match, a, b) => {
            return String(parseInt(a) * parseInt(b));
        });
        
        // Fold boolean operations
        code = code.replace(/true\s+and\s+true/g, 'true');
        code = code.replace(/false\s+or\s+false/g, 'false');
        code = code.replace(/not\s+false/g, 'true');
        code = code.replace(/not\s+true/g, 'false');
        
        return code;
    }

    removeJunkCode(code) {
        // Remove empty functions
        code = code.replace(/local\s+function\s+\w+\s*\(\s*\)\s*end/g, '');
        
        // Remove no-op assignments
        code = code.replace(/local\s+\w+\s*=\s*nil\s*;?/g, '');
        
        // Remove dead code after return
        code = code.replace(/return[^\n]*\n[\s\S]*?(?=\nend|\nfunction|\n$)/g, 'return\n');
        
        // Remove excessive empty lines
        code = code.replace(/\n{4,}/g, '\n\n\n');
        
        return code;
    }

    finalCleanup(code) {
        // Remove excessive newlines
        code = code.replace(/\n{3,}/g, '\n\n');
        
        // Trim each line
        code = code.split('\n').map(line => line.trimEnd()).join('\n');
        
        // Remove leading/trailing empty lines
        code = code.trim();
        
        return code;
    }

    getReport() {
        const advanced = this.advanced.getReport();
        return {
            stringDecoding: advanced.stringDecoding,
            controlFlow: advanced.controlFlow,
            junkRemoval: advanced.junkRemoval,
            constants: advanced.constants,
            beautify: advanced.beautify || '✅ Applied',
            vmExtraction: advanced.vmExtraction || '⚠️ Attempted'
        };
    }

    beautify(code) {
        return beautifyCode(code);
    }

    // Public method with error handling
    process(code) {
        try {
            return this.processSafe(code);
        } catch (error) {
            console.error('[ERROR]', error.message);
            
            // Partial deobfuscation on error
            return {
                code: code,
                detectedObfuscators: ['Error'],
                report: {
                    stringDecoding: '⚠️ Failed',
                    controlFlow: '⚠️ Failed',
                    junkRemoval: '⚠️ Failed',
                    constants: '⚠️ Failed',
                    beautify: '⚠️ Failed',
                    vmExtraction: '⚠️ Failed'
                },
                error: error.message
            };
        }
    }
}

module.exports = Deobfuscator;