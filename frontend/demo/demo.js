// Demo layer: answers every /api/* call inside the browser, so the real frontend runs without a server.
// Loaded first on each page of the demo build (see build.mjs); the production pages never load it.
// The responses repeat the shapes of backend/routes: NUMERIC and COUNT come as strings, dates as ISO strings.
(() => {
    const STATE_KEY = 'tootrade-demo-state';
    const SESSION_KEY = 'tootrade-demo-session';
    const DAY = 24 * 60 * 60 * 1000;
    // Dates in the seed are relative to today, so an old saved demo is seeded again
    const MAX_AGE = 14 * DAY;
    const root = new URL('.', document.currentScript.src).href;

    // --- Storage (falls back to memory when the browser blocks localStorage) ---
    const memory = {};
    const storage = {
        get(key) {
            try { return JSON.parse(localStorage.getItem(key)); } catch { return memory[key] ?? null; }
        },
        set(key, value) {
            memory[key] = value;
            try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* memory only */ }
        },
        remove(key) {
            delete memory[key];
            try { localStorage.removeItem(key); } catch { /* memory only */ }
        }
    };

    // --- Fictional seed data ---
    const daysAgo = (days) => new Date(Date.now() - days * DAY).toISOString();
    const phone = (n) => `+7(000)-000-${String(Math.floor(n / 100)).padStart(2, '0')}-${String(n % 100).padStart(2, '0')}`;

    function seed() {
        const admin = (id, name, surname, email, role, lastLogin) => ({
            id, name, surname, phone_number: phone(id), email, role, is_active: true,
            last_login_at: lastLogin === null ? null : daysAgo(lastLogin), created_at: daysAgo(700)
        });
        const admins = [
            admin(1, 'Alex', 'Morgan', 'alex@example.com', 'broker', 1),
            admin(2, 'Dana', 'Lee', 'dana@example.com', 'broker', 2),
            admin(3, 'Super', 'Admin', 'super@example.com', 'superadmin', null)
        ];
        const sellers = [
            [1, 'Mark', 'Stone'], [1, 'Nora', 'Field'], [2, 'Peter', 'Hill'], [2, 'Lina', 'Brook']
        ].map(([admin_id, name, surname], i) => ({
            id: i + 1, admin_id, name, surname, phone_number: phone(20 + i), notes: null, created_at: daysAgo(690)
        }));

        // seller, title, region, OKED, activity, price / tax / SGD / OS / payroll in millions, PUN %, licence, field, created, archived, sold
        const rows = [
            [1, 'LLC Demo Wholesale', 'astana', '46909', 'Wholesale trade', 30, 1.5, 15, 2, 3, 5, 'Trade licence', 'trade', 40],
            [2, 'LLC Sample IT Solutions', 'almaty', '62011', 'Software development', 15.5, 0.8, 8, 0.5, 4, 10, null, 'professional_activity', 32],
            [1, 'LLC Example Build', 'astana', '41201', 'Construction of buildings', 85, 4.5, 45, 15, null, 12, 'Category II', 'construction', 21],
            [2, 'LLC Placeholder Media', 'almaty', '73110', 'Advertising agency', 24, 1.1, 11, 1, 2.5, 14, null, 'services_and_business', 9],
            [3, 'LLC Test Retail', 'shymkent', '47111', 'Retail sales', 45, 3.2, 25, null, 5, 8.5, 'Alcohol licence', 'trade', 36],
            [4, 'LLC Mock Farms', 'north_kazakhstan_region', '01111', 'Growing crops', 120, 5, 40, 30, 6, 12, null, 'agriculture', 27],
            [3, 'LLC Sample Orchards', 'zhetysu_region', '01240', 'Apple farming', 55, 2, 20, 12, null, 15, null, 'agriculture', 15],
            [4, 'LLC Demo Architects', 'astana', '71111', 'Architecture and design', 38, 1.6, 16, 1, 5, 18, 'Category I', 'project_activity', 6],
            // Archive
            [1, 'LLC Sample Agro', 'almaty_region', '01111', 'Agriculture', 45, 1.2, 12, null, null, 8, null, 'agriculture', 660, 610, 1],
            [2, 'LLC Demo Services', 'karaganda_region', '96090', 'Business services', 32, 0.5, 5, null, null, 15, null, 'services_and_business', 600, 560, 1],
            [3, 'LLC Mock Import', 'astana', '46909', 'Import of goods', 80, 4.5, 45, null, null, 9, null, 'trade', 585, 530, 1],
            [4, 'LLC Example Wood', 'akmola_region', '16100', 'Wood processing', 42, 1.8, 18, null, null, 14, null, 'production', 560, 498, 1],
            [3, 'LLC Test Cotton', 'turkistan_region', '01160', 'Cotton farming', 48, 2.2, 22, null, null, 9, null, 'agriculture', 500, 470, 0],
            [1, 'LLC Placeholder Food', 'east_kazakhstan_region', '10110', 'Meat production', 120, 8, 80, null, null, 20, 'Food safety', 'production', 490, 440, 1],
            [4, 'LLC Sample Freight', 'west_kazakhstan_region', '49410', 'Freight transport', 68, 3.2, 32, null, null, 11, null, 'services_and_business', 455, 400, 1],
            [2, 'LLC Mock Auto', 'abai_region', '45111', 'Car dealer', 75, 4, 40, null, null, 8, null, 'trade', 420, 385, 0],
            [3, 'LLC Demo Software', 'zhetysu_region', '62011', 'Software', 58, 0.8, 8, null, null, 20, null, 'professional_activity', 400, 352, 1],
            [1, 'LLC Example Metals', 'zhambyl_region', '24440', 'Metal production', 140, 11, 110, null, null, 12, null, 'production', 370, 318, 1],
            [2, 'LLC Test Logistics', 'astana', '52291', 'Transport services', 65, 3, 30, null, null, 18, null, 'services_and_business', 330, 284, 1],
            [4, 'LLC Placeholder Rice', 'kyzylorda_region', '01112', 'Rice farming', 92, 4.8, 48, null, null, 13, null, 'agriculture', 300, 251, 1],
            [1, 'LLC Sample Market', 'almaty', '47111', 'Supermarkets', 95, 5.5, 55, null, null, 11, 'Alcohol licence', 'trade', 262, 220, 1],
            [3, 'LLC Mock Harbour', 'mangystau_region', '52220', 'Port operations', 150, 8.5, 85, null, null, 16, 'Port licence', 'services_and_business', 235, 188, 1],
            [2, 'LLC Demo Consulting', 'shymkent', '62021', 'IT consulting', 72, 0.9, 9, null, null, 25, null, 'professional_activity', 200, 158, 1],
            [4, 'LLC Example Hotels', 'almaty', '55101', 'Hotel business', 180, 9, 90, null, null, 15, null, 'services_and_business', 190, 140, 0],
            [1, 'LLC Test Pharma', 'aktobe_region', '46460', 'Pharmaceuticals', 130, 7, 70, null, null, 14, 'Pharma licence', 'trade', 165, 121, 1],
            [3, 'LLC Placeholder Wheat', 'kostanay_region', '01111', 'Wheat farming', 110, 5.5, 55, null, null, 12, null, 'agriculture', 130, 88, 1],
            [2, 'LLC Sample Energy', 'pavlodar_region', '35114', 'Energy production', 160, 15, 150, null, null, 9, 'Energy licence', 'production', 100, 56, 1],
            [4, 'LLC Demo Design', 'astana', '71111', 'Architecture', 85, 1.5, 15, null, null, 18, 'Category I', 'project_activity', 70, 25, 1]
        ];
        const million = (value) => Math.round(value * 1e6);
        const year = new Date().getFullYear();
        const clients = [];
        const addClient = (company, name, status, ago, notes = null) => {
            const id = clients.length + 1;
            clients.push({
                id, admin_id: company.owner_id, company_id: company.id, name, phone_number: phone(100 + id),
                status, notes, ip_address: null, created_at: daysAgo(ago)
            });
            return id;
        };

        const companies = rows.map((r, i) => {
            const [seller_id, title, region, oked, activity, price, tax, sgd, os, fot, pun, licenses, realactivity, created, archived, sold] = r;
            const finances = { sgd: million(sgd), pun };
            if (os) finances.os = million(os);
            if (fot) finances.fot = million(fot);
            const company = {
                id: i + 1, owner_id: sellers[seller_id - 1].admin_id, seller_id, title, region, oked, activity,
                price: String(million(price)),
                taxes: { [year - 2]: million(tax * 0.8), [year - 1]: million(tax) },
                finances, created_at: daysAgo(created), licenses, realactivity,
                status: 'active', client_id: null, archive_reason: null, archived_at: null, final_price: null
            };
            if (archived !== undefined) {
                company.archived_at = daysAgo(archived);
                company.status = sold ? 'sold' : 'unsold';
                const clientId = addClient(company, `Client ${company.id}`, sold ? 'success' : 'denial', archived + 12);
                if (sold) {
                    company.client_id = clientId;
                    company.final_price = String(million(price * 0.95));
                } else {
                    company.archive_reason = 'Owner decided not to sell the business';
                }
            }
            return company;
        });

        const note = (text, ago) => ({ note: text, time: new Date(Date.now() - ago * DAY).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) });
        addClient(companies[0], 'Demo Client A', 'negotiation', 12, [note('Asked for the balance sheet', 11), note('Meeting planned for next week', 8)]);
        addClient(companies[0], 'Demo Client B', 'new', 2);
        addClient(companies[1], 'Demo Client C', 'work', 10, [note('Contract draft sent', 5)]);
        addClient(companies[2], 'Demo Client D', 'new', 1);
        addClient(companies[4], 'Demo Client E', 'negotiation', 9, [note('Wants a discount', 7)]);
        addClient(companies[5], 'Demo Client F', 'new', 3);
        addClient(companies[6], 'Demo Client G', 'work', 6);
        sellers[0].notes = [note('Prefers calls in the morning', 30)];

        return { seededAt: Date.now(), admins, sellers, companies, clients };
    }

    function loadState() {
        const saved = storage.get(STATE_KEY);
        if (saved && Date.now() - saved.seededAt < MAX_AGE) return saved;
        const fresh = seed();
        storage.set(STATE_KEY, fresh);
        return fresh;
    }

    const getSession = () => storage.get(SESSION_KEY) || {};
    const setSession = (changes) => storage.set(SESSION_KEY, { ...getSession(), ...changes });
    const nextId = (list) => list.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const now = () => new Date().toISOString();

    // --- Shared checks, the same rules as in the backend ---
    class ApiError extends Error {
        constructor(status, body) { super(); this.status = status; this.body = body; }
    }
    const fail = (status, message) => { throw new ApiError(status, { message, error: message }); };

    const PHONE_RE = /^\+7\(\d{3}\)-\d{3}-\d{2}-\d{2}$/;
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isText = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max;

    function currentAdmin(db, role) {
        const session = getSession();
        if (!session.adminId) fail(401, 'Connection is prohibited');
        const admin = db.admins.find((a) => a.id === session.adminId);
        if (!admin || !admin.is_active) fail(403, 'Invalid token');
        if (role && admin.role !== role) fail(403, 'Forbidden');
        return admin;
    }

    function matchesFilters(company, f) {
        const price = Number(company.price);
        if (f.priceMin && price < Number(f.priceMin)) return false;
        if (f.priceMax && price > Number(f.priceMax)) return false;
        // As in SQL: a company without the figure stays in the results
        for (const key of ['sgd', 'pun', 'os', 'fot']) {
            const value = company.finances?.[key];
            if (value === undefined || value === null) continue;
            if (f.finances?.[`${key}Min`] && Number(value) < Number(f.finances[`${key}Min`])) return false;
            if (f.finances?.[`${key}Max`] && Number(value) > Number(f.finances[`${key}Max`])) return false;
        }
        if (f.region && f.region !== 'all' && company.region !== f.region) return false;
        if (f.license === 'yes' && !company.licenses) return false;
        if (f.license === 'no' && company.licenses) return false;
        return !f.realactivity?.length || f.realactivity.includes(company.realactivity);
    }

    const searchResult = (companies) => companies.length
        ? { message: 'Filter successfully applied!', companies }
        : { message: 'No companies found', companies: [] };

    // --- Public site ---
    function publicCompanies(db) {
        return db.companies.flatMap((c) => {
            const broker = db.admins.find((a) => a.id === c.owner_id && a.is_active);
            if (c.status !== 'active' || !broker) return [];
            const { id, title, region, oked, realactivity, activity, licenses, price, taxes, finances } = c;
            return [{ id, title, region, oked, realactivity, activity, licenses, price, taxes, finances, name: broker.name, phone_number: broker.phone_number }];
        });
    }

    function checkContact(body) {
        if (!isText(body.name, 20)) fail(400, 'Invalid name');
        if (!PHONE_RE.test(body.phone_number)) fail(400, 'Invalid phone number');
    }

    // --- Broker panel ---
    const ownCompany = (db, me, id) => db.companies.find((c) => c.id === Number(id) && c.owner_id === me.id);

    function resolveSeller(db, me, body) {
        let id = Number(body.seller_id) || null;
        if (!id && body.new_seller) {
            id = nextId(db.sellers);
            const { name, surname, phone_number } = body.new_seller;
            db.sellers.push({ id, admin_id: me.id, name, surname, phone_number, notes: null, created_at: now() });
        }
        if (!db.sellers.some((s) => s.id === id && s.admin_id === me.id)) fail(404, 'Seller not found');
        return id;
    }

    function companyFields(body, seller_id) {
        const { title, oked, region, realactivity, activity, licenses, price, taxes, finances } = body;
        return { title, oked, region, realactivity, activity, licenses: licenses || null, price: String(price), taxes, finances, seller_id };
    }

    function brokerCompanies(db, me, archived) {
        const lastRequest = (c) => db.clients.reduce((max, cl) => (cl.company_id === c.id && cl.created_at > max ? cl.created_at : max), '');
        return db.companies
            .filter((c) => c.owner_id === me.id && (c.status !== 'active') === archived)
            .sort((a, b) => lastRequest(b).localeCompare(lastRequest(a)) || b.id - a.id);
    }

    function addNote(record, note) {
        if (record) record.notes = [...(record.notes || []), note];
        return { message: 'Note added!' };
    }

    // --- Statistics ---
    const REGIONS = {
        almaty: 'Almaty', astana: 'Astana', shymkent: 'Shymkent', abai_region: 'Abai region',
        akmola_region: 'Akmola region', aktobe_region: 'Aktobe region', almaty_region: 'Almaty region',
        atyrau_region: 'Atyrau region', east_kazakhstan_region: 'East Kazakhstan region',
        zhambyl_region: 'Zhambyl region', zhetysu_region: 'Zhetysu region', west_kazakhstan_region: 'West Kazakhstan region',
        karaganda_region: 'Karaganda region', kostanay_region: 'Kostanay region', kyzylorda_region: 'Kyzylorda region',
        mangystau_region: 'Mangystau region', pavlodar_region: 'Pavlodar region', north_kazakhstan_region: 'North Kazakhstan region',
        turkistan_region: 'Turkistan region', ulytau_region: 'Ulytau region'
    };
    const ACTIVITIES = {
        trade: 'Trade', services_and_business: 'Services and business', production: 'Production',
        professional_activity: 'Professional activity', construction: 'Construction',
        agriculture: 'Agriculture', project_activity: 'Project activity'
    };
    const PALETTE = ['#fdd835', '#4ab73a', '#2f3e45', '#e74c3c', '#407991', '#cfd8dc', '#fbc02d'];
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    function closedDeals(db, q, yearOffset = 0) {
        const activities = q.realactivity ? q.realactivity.split(',') : [];
        return db.companies.filter((c) => {
            if (c.status === 'active') return false;
            if (q.region && q.region !== 'all' && c.region !== q.region) return false;
            if (q.broker && q.broker !== 'all' && c.owner_id !== Number(q.broker)) return false;
            if (activities.length && !activities.includes(c.realactivity)) return false;
            if (!q.period || q.period === 'all') return true;
            const date = new Date(c.archived_at);
            const year = new Date().getFullYear() - yearOffset - (q.period === 'last_year' ? 1 : 0);
            const quarter = /^q[1-4]$/.test(q.period) ? Number(q.period[1]) : null;
            return date.getFullYear() === year && (!quarter || Math.floor(date.getMonth() / 3) + 1 === quarter);
        });
    }
    const soldDeals = (db, q) => closedDeals(db, q).filter((c) => c.status === 'sold');
    const volume = (deals) => deals.reduce((sum, c) => sum + Number(c.final_price || 0), 0);

    function groupVolumes(deals, keyOf) {
        const groups = new Map();
        for (const deal of deals) groups.set(keyOf(deal), (groups.get(keyOf(deal)) || 0) + Number(deal.final_price || 0));
        return [...groups];
    }

    const statistics = {
        'get-admins': (db) => db.admins.filter((a) => a.role === 'broker').map(({ id, name, surname }) => ({ id, name, surname })),
        'sales-volume': (db, q) => {
            const months = groupVolumes(soldDeals(db, q), (c) => {
                const date = new Date(c.archived_at);
                return date.getFullYear() * 12 + date.getMonth();
            }).sort((a, b) => a[0] - b[0]);
            return { labels: months.map(([m]) => `${MONTHS[m % 12]} ${Math.floor(m / 12)}`), volumes: months.map(([, v]) => v) };
        },
        'win-loss': (db, q) => {
            const deals = closedDeals(db, q);
            const sold = deals.filter((c) => c.status === 'sold').length;
            return { sold, unsold: deals.length - sold };
        },
        leaderboard: (db, q) => {
            const brokers = groupVolumes(soldDeals(db, q), (c) => c.owner_id).sort((a, b) => b[1] - a[1]);
            return {
                labels: brokers.map(([id]) => { const a = db.admins.find((x) => x.id === id); return `${a.name} ${a.surname}`; }),
                volumes: brokers.map(([, v]) => v)
            };
        },
        regions: (db, q) => {
            const cells = groupVolumes(soldDeals(db, q), (c) => `${c.region}|${c.realactivity}`)
                .sort((a, b) => b[1] - a[1])
                .map(([key, value]) => [...key.split('|'), value]);
            const regions = [...new Set(cells.map((c) => c[0]))];
            const activities = [...new Set(cells.map((c) => c[1]))];
            return {
                labels: regions.map((r) => REGIONS[r] || r),
                datasets: activities.map((activity, i) => ({
                    label: ACTIVITIES[activity] || activity,
                    data: regions.map((region) => cells.find((c) => c[0] === region && c[1] === activity)?.[2] || 0),
                    backgroundColor: PALETTE[i % PALETTE.length],
                    borderRadius: 4
                }))
            };
        },
        kpi: (db, q) => {
            const metrics = (yearOffset) => {
                const deals = closedDeals(db, q, yearOffset);
                const sold = deals.filter((c) => c.status === 'sold');
                const days = sold.reduce((sum, c) => sum + (new Date(c.archived_at) - new Date(c.created_at)) / DAY, 0);
                return {
                    volume: volume(sold),
                    time: sold.length ? Math.round(days / sold.length) : 0,
                    winRate: deals.length ? Math.round((sold.length / deals.length) * 100) : 0
                };
            };
            const current = metrics(0);
            let trends = null;
            if (q.period && q.period !== 'all') {
                const previous = metrics(1);
                trends = {
                    volume: previous.volume > 0
                        ? Math.round(((current.volume - previous.volume) / previous.volume) * 100)
                        : (current.volume > 0 ? 100 : 0),
                    time: current.time - previous.time,
                    winRate: current.winRate - previous.winRate
                };
            }
            return { totalVolume: current.volume, timeToSell: current.time, winRate: current.winRate, trends };
        }
    };

    // --- Super admin ---
    function checkBroker(db, body, id = null) {
        if (!isText(body.name, 15)) fail(400, 'Invalid name');
        if (!isText(body.surname, 15)) fail(400, 'Invalid surname');
        if (!isText(body.phone_number, 20)) fail(400, 'Invalid phone number');
        if (!isText(body.email, 100) || !EMAIL_RE.test(body.email.trim())) fail(400, 'Invalid email');
        if ((!id || body.password) && (typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 72)) {
            fail(400, 'Invalid password');
        }
        const email = body.email.trim();
        if (db.admins.some((a) => a.email === email && a.id !== id)) fail(409, 'Email already exists');
        // The password is checked like in the real panel, but never stored
        return { name: body.name.trim(), surname: body.surname.trim(), phone_number: body.phone_number.trim(), email };
    }
    const findBroker = (db, id) => db.admins.find((a) => a.id === Number(id) && a.role === 'broker') || fail(404, 'Broker not found');

    // --- Routes: [method, path, role, handler(ctx) => body or [status, body]] ---
    const routes = [
        ['GET', '/api/client/companies', null, ({ db }) => publicCompanies(db)],
        ['POST', '/api/client/companies/search', null, ({ db, body }) => {
            if (body.priceMin && body.priceMax && Number(body.priceMin) > Number(body.priceMax)) {
                fail(400, 'priceMin cannot be greater than priceMax');
            }
            return searchResult(publicCompanies(db).filter((c) => matchesFilters(c, body)));
        }],
        ['POST', '/api/client/request', null, ({ db, body }) => {
            checkContact(body);
            const company = publicCompanies(db).find((c) => c.id === body.company_id) || fail(404, 'Company not found');
            // One request per company from one visitor
            if (db.clients.some((c) => c.company_id === company.id && c.ip_address === 'demo')) fail(409, 'Request already submitted');
            const client = {
                id: nextId(db.clients), admin_id: db.companies.find((c) => c.id === company.id).owner_id, company_id: company.id,
                name: body.name.trim(), phone_number: body.phone_number, status: 'new', notes: null,
                ip_address: 'demo', created_at: now()
            };
            db.clients.push(client);
            const { id, name, phone_number, company_id, status, created_at } = client;
            return [201, { message: 'Request successfully submitted!', company: { id, name, phone_number, company_id, status, created_at } }];
        }],

        ['POST', '/api/admins', null, () => fail(401, 'Invalid credentials')],
        ['GET', '/api/admins', null, ({ db }) => {
            const { name, surname, role } = currentAdmin(db);
            return { name, surname, role, impersonated: Boolean(getSession().impersonatedBy) };
        }],
        ['POST', '/api/admins/stop-impersonation', null, () => {
            const superId = getSession().impersonatedBy;
            if (!superId) fail(400, 'Not impersonating');
            setSession({ adminId: superId, impersonatedBy: null });
            return { message: 'Returned to super admin' };
        }],

        ['GET', '/api/admin/get/companies', 'broker', ({ db, me, query }) => brokerCompanies(db, me, query.status === 'archived')],
        ['GET', '/api/admin/get/companies/:id', 'broker', ({ db, me, id }) => ownCompany(db, me, id) || fail(404, 'Company not found')],
        ['POST', '/api/admin/companies/search', 'broker', ({ db, me, body }) => searchResult(
            brokerCompanies(db, me, Boolean(body.is_archived)).filter((c) =>
                matchesFilters(c, body)
                && (!['sold', 'unsold'].includes(body.status) || c.status === body.status)
                && (!body.seller || body.seller === 'all' || c.seller_id === Number(body.seller)))
        )],
        ['POST', '/api/admin/add/companies', 'broker', ({ db, me, body }) => {
            const company = {
                id: nextId(db.companies), owner_id: me.id, ...companyFields(body, resolveSeller(db, me, body)), created_at: now(),
                status: 'active', client_id: null, archive_reason: null, archived_at: null, final_price: null
            };
            db.companies.push(company);
            return [201, { message: 'Company successfully added!', company }];
        }],
        ['PUT', '/api/admin/update/companies/:id', 'broker', ({ db, me, body, id }) => {
            const company = ownCompany(db, me, id) || fail(404, 'Company not found');
            Object.assign(company, companyFields(body, resolveSeller(db, me, body)));
            return { message: 'Data has been modified', company };
        }],
        ['DELETE', '/api/admin/delete/companies/:id', 'broker', ({ db, me, id }) => {
            const company = ownCompany(db, me, id) || fail(404, 'Company not found');
            db.companies = db.companies.filter((c) => c !== company);
            db.clients = db.clients.filter((c) => c.company_id !== company.id);
            return { message: 'Company successfully deleted' };
        }],
        ['PUT', '/api/admin/companies/archive/:id', 'broker', ({ db, me, body, id }) => {
            if (!['sold', 'unsold'].includes(body.status)) fail(400, 'Invalid status');
            const company = ownCompany(db, me, id) || fail(404, 'Company not found');
            const requests = db.clients.filter((c) => c.company_id === company.id);
            const buyer = body.status === 'sold' && body.client_id
                ? requests.find((c) => c.id === Number(body.client_id)) || fail(404, 'Client not found')
                : null;
            Object.assign(company, {
                status: body.status, client_id: buyer?.id || null, archive_reason: body.archive_reason || null, archived_at: now(),
                final_price: body.final_price ? String(body.final_price) : null
            });
            if (body.status === 'unsold' || buyer) {
                for (const request of requests) request.status = request === buyer ? 'success' : 'denial';
            }
            return { message: 'Company successfully archived and statuses updated!', company };
        }],
        ['PUT', '/api/admin/companies/unarchive/:id', 'broker', ({ db, me, id }) => {
            const company = ownCompany(db, me, id) || fail(404, 'Company not found');
            Object.assign(company, { status: 'active', client_id: null, final_price: null, archive_reason: null, archived_at: null });
            for (const request of db.clients) if (request.company_id === company.id) request.status = 'work';
            return { message: 'Company successfully returned to catalog, statuses reset to work!', company };
        }],

        ['GET', '/api/admin/get/clients', 'broker', ({ db, me, query }) => db.clients
            .filter((c) => c.admin_id === me.id && (!query.company_id || c.company_id === Number(query.company_id)))
            .sort((a, b) => b.id - a.id)],
        ['GET', '/api/admin/crm/clients', 'broker', ({ db, me }) => {
            const list = db.clients.filter((c) => c.admin_id === me.id).sort((a, b) => b.id - a.id).map((c) => {
                const company = db.companies.find((x) => x.id === c.company_id);
                return { ...c, title: company.title, price: company.price, company_status: company.status };
            });
            return list.length ? list : { message: 'No clients found' };
        }],
        ['POST', '/api/admin/clients/note-add', 'broker', ({ db, me, body }) =>
            addNote(db.clients.find((c) => c.id === Number(body.clientId) && c.admin_id === me.id), body.noteBody)],
        ['PUT', '/api/admin/clients/status', 'broker', ({ db, me, body }) => {
            const client = db.clients.find((c) => c.id === Number(body.clientId) && c.admin_id === me.id);
            if (client) client.status = body.statusSelect;
            return { message: 'Status successfully changed!', result: { rows: client ? [client] : [] } };
        }],
        ['DELETE', '/api/admin/clients/delete', 'broker', ({ db, me, body }) => {
            const client = db.clients.find((c) => c.id === Number(body.clientId) && c.admin_id === me.id) || fail(404, 'No client found');
            db.clients = db.clients.filter((c) => c !== client);
            for (const company of db.companies) if (company.client_id === client.id) company.client_id = null;
            return { message: 'Request successfully deleted!' };
        }],

        ['GET', '/api/admin/get/sellers', 'broker', ({ db, me }) => db.sellers.filter((s) => s.admin_id === me.id).sort((a, b) => b.id - a.id)],
        ['GET', '/api/admin/get/sellers/:id', 'broker', ({ db, me, id }) =>
            db.sellers.find((s) => s.id === ownCompany(db, me, id)?.seller_id) || fail(404, 'No sellers found')],
        ['GET', '/api/admin/crm/sellers', 'broker', ({ db, me }) => {
            const list = db.sellers.filter((s) => s.admin_id === me.id).sort((a, b) => b.id - a.id).flatMap((s) => {
                const companies = db.companies.filter((c) => c.seller_id === s.id);
                return (companies.length ? companies : [null]).map((c) => ({
                    ...s, title: c?.title ?? null, price: c?.price ?? null, company_id: c?.id ?? null, status: c?.status ?? null
                }));
            });
            return list.length ? list : fail(404, 'No sellers found');
        }],
        ['POST', '/api/admin/sellers/note-add', 'broker', ({ db, me, body }) =>
            addNote(db.sellers.find((s) => s.id === Number(body.sellerId) && s.admin_id === me.id), body.noteBody)],
        ['PUT', '/api/admin/update/sellers/:id', 'broker', ({ db, me, body, id }) => {
            const seller = db.sellers.find((s) => s.id === Number(id) && s.admin_id === me.id) || fail(404, 'No sellers found');
            const { name, surname, phone_number } = body.newSellerData;
            Object.assign(seller, { name, surname, phone_number });
            return { message: 'Seller successfully updated!', id: seller.id };
        }],
        ['DELETE', '/api/admin/sellers/delete', 'broker', ({ db, me, body }) => {
            const seller = db.sellers.find((s) => s.id === Number(body.sellerId) && s.admin_id === me.id) || fail(404, 'No seller found');
            // The database refuses to delete a seller who still has companies
            if (db.companies.some((c) => c.seller_id === seller.id)) fail(400, 'Internal server error');
            db.sellers = db.sellers.filter((s) => s !== seller);
            return { message: 'Seller successfully deleted!' };
        }],
        ['GET', '/api/admin/statistics/:id', 'broker', ({ db, query, id }) => (statistics[id] || (() => fail(404, 'Not found')))(db, query)],

        ['GET', '/api/superadmin/overview', 'superadmin', ({ db }) => {
            const brokers = db.admins.filter((a) => a.role === 'broker');
            return {
                brokers_total: String(brokers.length),
                brokers_active: String(brokers.filter((a) => a.is_active).length),
                active_companies: String(db.companies.filter((c) => c.status === 'active').length),
                clients_new: String(db.clients.filter((c) => c.status === 'new').length),
                sales_volume: String(volume(db.companies.filter((c) => c.status === 'sold')))
            };
        }],
        ['GET', '/api/superadmin/brokers', 'superadmin', ({ db }) => db.admins.filter((a) => a.role === 'broker').map((a) => {
            const companies = db.companies.filter((c) => c.owner_id === a.id);
            const clients = db.clients.filter((c) => c.admin_id === a.id);
            const sold = companies.filter((c) => c.status === 'sold');
            const { id, name, surname, phone_number, email, is_active, last_login_at, created_at } = a;
            return {
                id, name, surname, phone_number, email, is_active, last_login_at, created_at,
                active_companies: String(companies.filter((c) => c.status === 'active').length),
                sold_companies: String(sold.length), sales_volume: String(volume(sold)),
                clients_total: String(clients.length), clients_new: String(clients.filter((c) => c.status === 'new').length),
                sellers_total: String(db.sellers.filter((s) => s.admin_id === a.id).length)
            };
        })],
        ['POST', '/api/superadmin/brokers', 'superadmin', ({ db, body }) => {
            const broker = {
                id: nextId(db.admins), ...checkBroker(db, body), role: 'broker', is_active: true, last_login_at: null, created_at: now()
            };
            db.admins.push(broker);
            return [201, { message: 'Broker successfully added!', id: broker.id }];
        }],
        ['PUT', '/api/superadmin/brokers/:id', 'superadmin', ({ db, body, id }) => {
            const broker = findBroker(db, id);
            Object.assign(broker, checkBroker(db, body, broker.id));
            return { message: 'Broker successfully updated!' };
        }],
        ['PATCH', '/api/superadmin/brokers/:id/status', 'superadmin', ({ db, body, id }) => {
            if (typeof body.is_active !== 'boolean') fail(400, 'Invalid input');
            findBroker(db, id).is_active = body.is_active;
            return { message: body.is_active ? 'Broker unblocked' : 'Broker blocked' };
        }],
        ['DELETE', '/api/superadmin/brokers/:id', 'superadmin', ({ db, body, id }) => {
            const broker = findBroker(db, id);
            if (body.transfer_to) {
                const target = findBroker(db, body.transfer_to);
                if (target === broker) fail(400, 'Invalid input');
                for (const s of db.sellers) if (s.admin_id === broker.id) s.admin_id = target.id;
                for (const c of db.companies) if (c.owner_id === broker.id) c.owner_id = target.id;
                for (const c of db.clients) if (c.admin_id === broker.id) c.admin_id = target.id;
            } else {
                db.clients = db.clients.filter((c) => c.admin_id !== broker.id);
                db.companies = db.companies.filter((c) => c.owner_id !== broker.id);
                db.sellers = db.sellers.filter((s) => s.admin_id !== broker.id);
            }
            db.admins = db.admins.filter((a) => a !== broker);
            return { message: 'Broker successfully deleted!' };
        }],
        ['POST', '/api/superadmin/brokers/:id/impersonate', 'superadmin', ({ db, me, id }) => {
            const broker = findBroker(db, id);
            if (!broker.is_active) fail(404, 'Broker not found');
            setSession({ adminId: broker.id, impersonatedBy: me.id });
            return { message: 'Impersonation started' };
        }]
    ].map(([method, path, role, handler]) => ({
        method, role, handler, pattern: new RegExp(`^${path.replace(':id', '([^/]+)')}/?$`)
    }));

    function handle(method, url, rawBody) {
        const db = loadState();
        for (const route of routes) {
            const match = route.method === method && url.pathname.match(route.pattern);
            if (!match) continue;
            const me = route.role ? currentAdmin(db, route.role) : null;
            const result = route.handler({
                db, me, id: match[1], query: Object.fromEntries(url.searchParams), body: rawBody ? JSON.parse(rawBody) : {}
            });
            if (method !== 'GET') storage.set(STATE_KEY, db);
            return Array.isArray(result) && Number.isInteger(result[0]) && result.length === 2 ? result : [200, result];
        }
        return fail(404, 'Not found');
    }

    const realFetch = window.fetch.bind(window);
    window.fetch = async (input, options = {}) => {
        const url = new URL(input instanceof Request ? input.url : input, location.href);
        if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return realFetch(input, options);

        let status, body;
        try {
            [status, body] = handle((options.method || 'GET').toUpperCase(), url, options.body);
        } catch (error) {
            if (!(error instanceof ApiError)) console.error('Demo API error:', error);
            [status, body] = error instanceof ApiError ? [error.status, error.body] : [500, { error: 'Internal server error' }];
        }
        return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    };

    // --- Pages: what the backend does with redirects ---
    const LOGIN = 'admin/login/login.html';
    const HOME = { broker: 'admin/companies/companies.html', superadmin: 'admin/superadmin/superadmin.html' };
    const page = location.href.slice(root.length).replace(/[?#].*$/, '');

    function enterAs(role) {
        const db = loadState();
        const admin = db.admins.find((a) => a.role === role && a.is_active);
        if (!admin) return;
        admin.last_login_at = now();
        storage.set(STATE_KEY, db);
        setSession({ adminId: admin.id, impersonatedBy: null });
        location.href = root + HOME[role];
    }

    function resetDemo() {
        storage.remove(STATE_KEY);
        storage.remove(SESSION_KEY);
        location.href = root + 'index.html';
    }

    if (page.startsWith('admin/') && page !== LOGIN) {
        const admin = loadState().admins.find((a) => a.id === getSession().adminId && a.is_active);
        if (!admin) location.replace(root + LOGIN);
        else if (page.startsWith('admin/superadmin/') !== (admin.role === 'superadmin')) location.replace(root + HOME[admin.role]);
    }

    // The logout button is a plain form, it doesn't go through fetch
    document.addEventListener('submit', (event) => {
        if (event.target.getAttribute('action') !== '/api/admins/logout') return;
        event.preventDefault();
        setSession({ adminId: null, impersonatedBy: null });
        location.href = root + LOGIN;
    }, true);

    // The office map needs a third-party key, so the demo shows a placeholder instead
    window.ymaps = { ready() {} };

    // --- Demo controls ---
    const styles = `
        .demo-bar { position: fixed; bottom: 12px; left: 50%; transform: translateX(-50%); z-index: 900; display: flex; flex-wrap: wrap;
            justify-content: center; align-items: center; gap: 4px 12px; max-width: calc(100vw - 24px); padding: 7px 16px; border-radius: 20px;
            background: #2f3e45; color: #fff; font: 13px/1.5 Arial, sans-serif; box-shadow: 0 3px 14px rgba(0, 0, 0, .3); }
        .demo-bar strong { color: #fdd835; }
        .demo-bar button { padding: 2px 0; border: 0; background: none; color: #fff; font: inherit; text-decoration: underline; cursor: pointer; }
        .demo-bar button:hover, .demo-bar button:focus-visible { color: #fdd835; }
        @media (max-width: 600px) { .demo-bar { left: 12px; right: 12px; bottom: 8px; transform: none; gap: 0 10px; padding: 5px 10px; font-size: 12px; } }
        .demo-entry { display: grid; gap: 12px; }
        .demo-entry button { padding: 13px; border: 0; border-radius: 6px; background: #fdd835; color: #111; font: 600 15px Arial, sans-serif; cursor: pointer; }
        .demo-entry button + button { background: #2f3e45; color: #fff; }
        .demo-entry button:hover { filter: brightness(.95); }
        .demo-entry p { margin: 0; color: #5f7078; font: 13px/1.5 Arial, sans-serif; text-align: center; }
        .demo-map { display: flex; align-items: center; justify-content: center; min-height: 260px; background: #e3e8ea; color: #4d5c63; }
    `;

    function button(text, onClick) {
        const node = document.createElement('button');
        node.type = 'button';
        node.textContent = text;
        node.addEventListener('click', onClick);
        return node;
    }

    document.addEventListener('DOMContentLoaded', () => {
        const style = document.createElement('style');
        style.textContent = styles;
        document.head.append(style);

        const bar = document.createElement('div');
        bar.className = 'demo-bar';
        bar.setAttribute('role', 'region');
        bar.setAttribute('aria-label', 'Demo controls');
        const label = document.createElement('strong');
        label.textContent = 'Demo version, fictional data';
        bar.append(label);
        if (page.startsWith('admin/')) bar.append(button('Public site', () => { location.href = root + 'index.html'; }));
        bar.append(
            button('Open demo as broker', () => enterAs('broker')),
            button('Open as super admin', () => enterAs('superadmin')),
            button('Reset demo', resetDemo)
        );
        // Outside <body>: the panel's body is a flex row and must keep its layout
        document.documentElement.append(bar);

        const map = document.getElementById('yandexMap');
        if (map) {
            map.classList.add('demo-map');
            map.textContent = 'The map is turned off in the demo';
        }

        // The public site has its own #loginForm for clients: only the panel's one is replaced
        const form = page === LOGIN && document.getElementById('loginForm');
        if (form) {
            form.hidden = true;
            form.style.display = 'none';
            const entry = document.createElement('div');
            entry.className = 'demo-entry';
            const hint = document.createElement('p');
            hint.textContent = 'No password needed. Everything runs in your browser, changes stay on this device.';
            entry.append(
                button('Open demo as broker', () => enterAs('broker')),
                button('Open demo as super admin', () => enterAs('superadmin')),
                hint
            );
            form.after(entry);
        }
    });
})();
