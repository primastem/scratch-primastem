import React from 'react';
import PropTypes from 'prop-types';
import {injectIntl, intlShape} from 'react-intl';
import VM from 'scratch-vm';

/**
 * Self-contained translations for the connect button. Keyed by the language part
 * of the GUI locale (e.g. "pt-br" -> "pt"). Falls back to English. Kept here rather
 * than in the scratch-l10n catalogs to avoid touching the upstream message pipeline.
 */
const STRINGS = {
    connect: {
        en: 'Connect robot', ru: 'Подключить робота', fr: 'Connecter le robot',
        de: 'Roboter verbinden', es: 'Conectar robot', it: 'Collega robot',
        pt: 'Conectar robô', nl: 'Robot verbinden', pl: 'Połącz robota',
        uk: 'Підключити робота'
    },
    connected: {
        en: 'Robot', ru: 'Робот', fr: 'Robot', de: 'Roboter', es: 'Robot',
        it: 'Robot', pt: 'Robô', nl: 'Robot', pl: 'Robot', uk: 'Робот'
    },
    titleConnect: {
        en: 'PrimaSTEM: connect robot', ru: 'PrimaSTEM: подключить робота',
        fr: 'PrimaSTEM : connecter le robot', de: 'PrimaSTEM: Roboter verbinden',
        es: 'PrimaSTEM: conectar robot', it: 'PrimaSTEM: collega robot',
        pt: 'PrimaSTEM: conectar robô', nl: 'PrimaSTEM: robot verbinden',
        pl: 'PrimaSTEM: połącz robota', uk: 'PrimaSTEM: підключити робота'
    },
    titleConnected: {
        en: 'PrimaSTEM: connected (click to disconnect)',
        ru: 'PrimaSTEM: подключён (нажмите, чтобы отключить)',
        fr: 'PrimaSTEM : connecté (cliquez pour déconnecter)',
        de: 'PrimaSTEM: verbunden (zum Trennen klicken)',
        es: 'PrimaSTEM: conectado (clic para desconectar)',
        it: 'PrimaSTEM: connesso (clic per disconnettere)',
        pt: 'PrimaSTEM: conectado (clique para desconectar)',
        nl: 'PrimaSTEM: verbonden (klik om te verbreken)',
        pl: 'PrimaSTEM: połączono (kliknij, aby rozłączyć)',
        uk: 'PrimaSTEM: підключено (натисніть, щоб відключити)'
    },
    // Problems reported by the extension (runtime event PRIMASTEM_PROBLEM): text and tooltip.
    stuck: {
        en: 'Robot is stuck', ru: 'Робот застрял', fr: 'Le robot est bloqué',
        de: 'Roboter steckt fest', es: 'El robot está atascado', it: 'Il robot è bloccato',
        pt: 'O robô está preso', nl: 'Robot zit vast', pl: 'Robot utknął',
        uk: 'Робот застряг'
    },
    stuckHint: {
        en: 'The robot could not finish the move. Check that nothing blocks or holds it.',
        ru: 'Робот не смог закончить ход. Проверь, что ему ничего не мешает и его никто не держит.',
        fr: 'Le robot n’a pas pu terminer le mouvement. Vérifie que rien ne le bloque ni ne le retient.',
        de: 'Der Roboter konnte die Bewegung nicht beenden. Prüfe, ob ihn etwas blockiert oder festhält.',
        es: 'El robot no pudo terminar el movimiento. Comprueba que nada lo bloquee ni lo sujete.',
        it: 'Il robot non ha potuto finire il movimento. Controlla che niente lo blocchi o lo trattenga.',
        pt: 'O robô não conseguiu terminar o movimento. Verifique se nada o bloqueia ou segura.',
        nl: 'De robot kon de beweging niet afmaken. Kijk of niets hem blokkeert of vasthoudt.',
        pl: 'Robot nie mógł dokończyć ruchu. Sprawdź, czy nic go nie blokuje ani nie trzyma.',
        uk: 'Робот не зміг закінчити хід. Перевір, що йому ніщо не заважає і його ніхто не тримає.'
    },
    connectProblem: {
        en: 'Robot is not connected', ru: 'Робот не подключён', fr: 'Le robot n’est pas connecté',
        de: 'Roboter ist nicht verbunden', es: 'El robot no está conectado',
        it: 'Il robot non è collegato', pt: 'O robô não está conectado',
        nl: 'Robot is niet verbonden', pl: 'Robot nie jest połączony', uk: 'Робот не підключений'
    },
    connectProblemHint: {
        en: 'Turn the robot on, keep it close and connect again. Bluetooth must be on; use Chrome or Edge.',
        ru: 'Включи робота, поставь его рядом и подключи снова. Нужен включённый Bluetooth и браузер Chrome или Edge.',
        fr: 'Allume le robot, garde-le près de toi et reconnecte-le. Il faut le Bluetooth activé et Chrome ou Edge.',
        de: 'Schalte den Roboter ein, stelle ihn in die Nähe und verbinde ihn erneut. Bluetooth muss an sein; nutze Chrome oder Edge.',
        es: 'Enciende el robot, ponlo cerca y conéctalo otra vez. El Bluetooth debe estar activado; usa Chrome o Edge.',
        it: 'Accendi il robot, tienilo vicino e collegalo di nuovo. Il Bluetooth deve essere attivo; usa Chrome o Edge.',
        pt: 'Ligue o robô, deixe-o por perto e conecte de novo. O Bluetooth deve estar ligado; use Chrome ou Edge.',
        nl: 'Zet de robot aan, houd hem dichtbij en verbind opnieuw. Bluetooth moet aan staan; gebruik Chrome of Edge.',
        pl: 'Włącz robota, postaw go blisko i połącz ponownie. Bluetooth musi być włączony; użyj Chrome lub Edge.',
        uk: 'Увімкни робота, постав його поруч і підключи знову. Потрібен увімкнений Bluetooth і браузер Chrome або Edge.'
    }
};

const PROBLEM_EVENT = 'PRIMASTEM_PROBLEM';
const PROBLEMS = {
    stuck: {text: 'stuck', hint: 'stuckHint'},
    connect: {text: 'connectProblem', hint: 'connectProblemHint'}
};

const tr = (key, locale) => {
    const lang = (locale || 'en').toLowerCase().split('-')[0];
    const table = STRINGS[key];
    return table[lang] || table.en;
};

/**
 * Menu-bar button to connect/disconnect the PrimaSTEM robot.
 * Visible only when the PrimaSTEM extension is loaded. The click is a real user
 * gesture, so the extension's navigator.bluetooth.requestDevice() is allowed.
 */
class PrimastemConnect extends React.Component {
    constructor (props) {
        super(props);
        this.handleClick = this.handleClick.bind(this);
        this.refresh = this.refresh.bind(this);
        this.handleProblem = this.handleProblem.bind(this);
        this.state = {loaded: false, connected: false, hover: false, problem: null};
    }
    componentDidMount () {
        this._timer = setInterval(this.refresh, 700);
        this.refresh();
        this.props.vm.runtime.on(PROBLEM_EVENT, this.handleProblem);
    }
    componentWillUnmount () {
        clearInterval(this._timer);
        this.props.vm.runtime.removeListener(PROBLEM_EVENT, this.handleProblem);
    }
    call (op) {
        const rt = this.props.vm && this.props.vm.runtime;
        if (!rt) return undefined;
        const fn = (rt.getOpcodeFunction && rt.getOpcodeFunction(`primastem_${op}`)) ||
            (rt._primitives && rt._primitives[`primastem_${op}`]);
        return fn ? fn({}, {}) : undefined;
    }
    refresh () {
        const vm = this.props.vm;
        const loaded = !!(vm && vm.extensionManager && vm.extensionManager.isExtensionLoaded &&
            vm.extensionManager.isExtensionLoaded('primastem'));
        let connected = false;
        if (loaded) {
            try {
                connected = !!this.call('isConnected');
            } catch (e) {
                connected = false;
            }
        }
        if (loaded !== this.state.loaded || connected !== this.state.connected) {
            this.setState({loaded, connected});
        }
    }
    handleProblem (problem) {
        this.setState({problem});
    }
    handleClick () {
        if (this.state.connected) {
            this.call('disconnect');
        } else {
            // requestDevice must run inside this user gesture
            const r = this.call('connect');
            if (r && typeof r.then === 'function') r.then(this.refresh, this.refresh);
        }
        setTimeout(this.refresh, 300);
    }
    render () {
        if (!this.state.loaded) return null;
        const connected = this.state.connected;
        const locale = this.props.intl && this.props.intl.locale;
        const wrap = {
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            height: '100%',
            padding: '0 12px',
            cursor: 'pointer',
            color: 'white',
            fontWeight: 'bold',
            whiteSpace: 'nowrap',
            userSelect: 'none',
            background: this.state.hover ? 'rgba(0, 0, 0, 0.15)' : 'transparent'
        };
        const dot = {
            width: '9px',
            height: '9px',
            borderRadius: '50%',
            background: connected ? '#3fdc7a' : '#ffd23f',
            boxShadow: '0 0 0 2px rgba(255,255,255,0.35)'
        };
        const problem = PROBLEMS[this.state.problem];
        // Hangs under the button: the menu bar has no spare width on a small screen.
        const message = {
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            zIndex: 1,
            padding: '6px 12px',
            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.35)',
            borderRadius: '12px',
            background: '#ffd23f',
            color: '#3b2f00',
            fontWeight: 'bold',
            whiteSpace: 'nowrap'
        };
        return (
            <div style={{position: 'relative', height: '100%'}}>
                <div
                    style={wrap}
                    title={connected ? tr('titleConnected', locale) : tr('titleConnect', locale)}
                    onMouseEnter={() => this.setState({hover: true})}
                    onMouseLeave={() => this.setState({hover: false})}
                    onClick={this.handleClick}
                >
                    <span role="img" aria-label="ladybug">{'🐞'}</span>
                    <span style={dot} />
                    <span>{connected ? tr('connected', locale) : tr('connect', locale)}</span>
                </div>
                {/* always mounted: screen readers announce changes only inside an existing region */}
                <span role="status">
                    {problem ? (
                        <span style={message} title={tr(problem.hint, locale)}>
                            {tr(problem.text, locale)}
                        </span>
                    ) : null}
                </span>
            </div>
        );
    }
}

PrimastemConnect.propTypes = {
    intl: intlShape,
    vm: PropTypes.instanceOf(VM).isRequired
};

export default injectIntl(PrimastemConnect);
