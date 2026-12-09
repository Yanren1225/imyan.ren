import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const linkFile = path.join(__dirname, 'static/link.json');

const linksData = JSON.parse(fs.readFileSync(linkFile, 'utf-8'));

const HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
};

async function fetchStatus(url, method) {
    const response = await fetch(url, {
        method,
        signal: AbortSignal.timeout(10000),
        headers: HEADERS
    });
    await response.body?.cancel().catch(() => {});
    return response;
}

async function checkLink(url) {
    try {
        try {
            const response = await fetchStatus(url, 'HEAD');
            if (response.ok) {
                return { status: 'OK', code: response.status };
            }
        } catch {
            // Fall through to GET when HEAD throws
        }

        // Try GET if HEAD throws or returns non-OK (some servers block HEAD)
        const responseGet = await fetchStatus(url, 'GET');
        if (responseGet.ok) {
            return { status: 'OK', code: responseGet.status };
        }
        return { status: 'FAIL', code: responseGet.status };
    } catch (error) {
        return { status: 'ERROR', message: error instanceof Error ? error.message : String(error) };
    }
}

async function main() {
    console.log('Starting link check...');
    const results = [];

    for (const category of linksData) {
        const isAccessDenied = category.class_desc === 'isAccessDenied';
        console.log(`\nChecking category: ${category.class_name || category.class_desc || 'Unnamed'}`);
        if (!category.link_list) continue;

        for (const item of category.link_list) {
            process.stdout.write(`Checking ${item.name} (${item.link}) ... `);
            const linkResult = await checkLink(item.link);
            console.log(linkResult.status === 'OK' ? '✅' : `❌ (${linkResult.code || linkResult.message})`);
            results.push({ name: item.name, url: item.link, kind: 'link', isAccessDenied, status: linkResult });

            if (typeof item.avatar === 'string' && item.avatar.trim()) {
                process.stdout.write(`Checking ${item.name} avatar (${item.avatar}) ... `);
                const avatarResult = await checkLink(item.avatar);
                console.log(avatarResult.status === 'OK' ? '✅' : `❌ (${avatarResult.code || avatarResult.message})`);
                results.push({ name: item.name, url: item.avatar, kind: 'avatar', isAccessDenied, status: avatarResult });
            }
        }
    }

    console.log('\n--- Summary ---');
    const failures = results.filter(r => r.status.status !== 'OK');
    const activeFailures = failures.filter(r => !r.isAccessDenied);
    if (failures.length === 0) {
        console.log('All links are accessible!');
    } else {
        console.log(`${failures.length} URLs failed (${activeFailures.length} active):`);
        failures.forEach(f => {
            const tag = f.isAccessDenied ? 'denied' : 'active';
            console.log(`- [${tag}] ${f.name} (${f.kind}: ${f.url}): ${f.status.code || f.status.message}`);
        });
    }

    if (activeFailures.length > 0) {
        process.exitCode = 1;
    }
}

main();
