import { faShirt } from "@fortawesome/free-solid-svg-icons";
import { COMMAND, MOD_KEY, MOD_NAME, MOD_VERSION } from "@/config";
import { setLanguage, t } from "@/i18n";
import { bootstrap } from "@/sdk/bootstrap";
import { logger, runStep } from "@/sdk/log";
import { setModalTheme } from "@/sdk/ui/modal";
import { setUiTexts } from "@/sdk/ui/texts";
import { toasts } from "@/sdk/ui/toasts";
import { commit, loadStore, store } from "@/storage/store";
import { registerStudio } from "@/studio/open";
import { registerWardrobe } from "@/ui/open";

function loadData(): void {
    const { imported } = loadStore(Player.MemberNumber!);
    setLanguage(store().settings.language);
    if (imported > 0) toasts.success({ title: MOD_NAME, message: t("toasts.bcom_first_import", { count: imported }), duration: 8000 });
}

function texts(): void {
    setUiTexts({
        confirm: () => t("common.confirm"),
        ok: () => t("common.ok"),
        cancel: () => t("common.cancel"),
        back: () => t("common.back")
    });
    setModalTheme({ primaryIcon: faShirt });
}

function announceUpdate(): void {
    const previous = store().settings.lastVersion;
    if (previous === MOD_VERSION) return;
    commit((data) => {
        data.settings.lastVersion = MOD_VERSION;
    });
    if (previous) toasts.info({ title: MOD_NAME, message: t("toasts.updated", { version: MOD_VERSION }), duration: 8000 });
}

function initialize(): void {
    const ok = [loadData, texts, registerWardrobe, registerStudio].map(runStep).every(Boolean);
    runStep(announceUpdate);
    if (!ok) {
        toasts.error({ title: t("toasts.mod_failed", { name: MOD_NAME }), message: MOD_VERSION, duration: 10000 });
        return;
    }
    logger.log(`Ready! ${MOD_VERSION}`);
    toasts.success({ title: t("toasts.mod_loaded", { name: MOD_NAME }), message: t("toasts.how_to_open", { command: `/${COMMAND}` }), duration: 5000 });
}

bootstrap({
    name: MOD_NAME,
    key: MOD_KEY,
    version: MOD_VERSION,
    fontFamily: () => CommonGetFontName(),
    onReady: initialize
});
