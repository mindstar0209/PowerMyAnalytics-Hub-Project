
function onInstall() {
    onOpen();
}

function onOpen() {
    const menu = SpreadsheetApp.getUi().createAddonMenu();
    try {
        if (!api.isAuthValid()) {
            throw new Error("Need authentication")
        }
        menu.addItem('Show Sidebar', 'showSidebar');
        menu.addItem('Log Out', 'signOut');
    } catch (e) {
        //console.log('Sheets: ' + 'Exception in onOpen():', e);
        menu.addItem('Log In', 'openAuthenticationDialog');
    }

    menu.addToUi();
}

function showSidebar() {
    // Show a 300px sidebar

    const html = HtmlService.createTemplateFromFile('index_authorized'); // PRODUCTION: Uncomment this
    //const html = HtmlService.createTemplateFromFile('index_authorized_dev'); // TEST
    SpreadsheetApp.getUi().showSidebar(html.evaluate().setTitle('Sheets Data Connector'));

    // Create installable triggers, using elevated permissions that are not available in onOpen()

    triggerCreateOnEdit();
    triggerCreateOnChange();
}

function openAuthenticationDialog() {
    const authorizationUrl = api.getOAuthService().getAuthorizationUrl();
    const html = HtmlService.createTemplateFromFile('index_unauthorized');
    html.authorizationUrl = authorizationUrl;

    SpreadsheetApp.getUi().showModalDialog(html.evaluate(), ' ');
}

function signOut() {
    api.resetAuth();
    closeSidebar();
    onOpen();
}

function closeModal() {
    const output = HtmlService.createHtmlOutput('<script>google.script.host.close();</script>');
    SpreadsheetApp.getUi().showModalDialog(output, 'Loading ...');
}

function closeSidebar() {
    const html = HtmlService.createHtmlOutput('<script>google.script.host.close();</script>');
    SpreadsheetApp.getUi().showSidebar(html.setTitle('Logging out ...'));
}

function showAlert(message: string) {
    var ui = SpreadsheetApp.getUi();
    ui.alert(message);
}

function showAlertConfirm(message: string) {
    var ui = SpreadsheetApp.getUi();
    var result = ui.alert(message, 'Are you sure you want to continue?', ui.ButtonSet.YES_NO);

    if (result == ui.Button.YES) {
    } else {
    }
}
