async function switchViewFromModelID(model, sku) {
    localStorage.setItem("model", JSON.stringify(model));
    localStorage.setItem("sku", sku);
    if (sku === null || sku === "") {
        document.getElementById("scan_button-c").innerText = "Incompatible Device";
        return;
    }
    console.log("Switching view from model ID " + model.base);
    if (model.base == "B181") {
        window.location.href = "MainControl_one";
    } else if (model.base == "B157") {
        window.location.href = "MainControl_sticks";
    } else if (model.base == "B155") {
        window.location.href = "MainControl_two";
    } else if (model.base == "B163") {
        window.location.href = "MainControl_corsola";
    } else if (model.base == "B171") {
        window.location.href = "MainControl_twos";
    } else if (model.base == "B172" || model.base == "B195") {
        window.location.href = "MainControl_espeon";
    } else if (model.base == "B168") {
        window.location.href = "MainControl_donphan";
    } else if (model.base == "B174") {
        window.location.href = "MainControl_flaaffy";
    } else if (model.base == "B162") {
        window.location.href = "MainControl_cleffa";
    } else if (model.base == "B184") {
        window.location.href = "MainControl_gligar";
    } else if (model.base == "B179" || model.base == "B197") {
        window.location.href = "MainControl_girafarig";
    } else if (model.base == "B185") {
        window.location.href = "MainControl_hoothoot";
    } else if (model.base == "B170") {
        window.location.href = "MainControl_elekid";
    } else if (model.base == "B164") {
        window.location.href = "MainControl_crobat";
    } else if (model.base == "B175") {
        window.location.href = "MainControl_forretress";
    } else if (model.base == "B173") {
        window.location.href = "MainControl_feraligator";
    } else if (model.base == "B189") {
        window.location.href = "MainControl_igglybuff";
    } else if (model.base == "B186") {
        window.location.href = "MainControl_hoppip";
    } else if (model.base == "B190") {
        window.location.href = "MainControl_jumpluff";
    } else if (model.base == "B192") {
        window.location.href = "MainControl_lanturn";
    } else {
        document.getElementById("scan_button-c").innerText = "Incompatible Device";
    }
}
async function scanNewDevices() {
    document.getElementById("device_container").innerHTML = '<img src="../assets/loading.svg" alt="loading_animation" class="h-[80px] w-[80px] m-auto" id="loading_animation" />';
    document.getElementById("scan_button").style.display = "none";
    const SPP_UUID = "aeac4a03-dff5-498f-843a-34487cf133eb";
    const FASTPAIR_UUID = "df21fe2c-2515-4fdb-8886-f12c4d67927c";
    sppPort = await navigator.serial.requestPort({
        allowedBluetoothServiceClassIds: [FASTPAIR_UUID],
        filters: [{ bluetoothServiceClassId: FASTPAIR_UUID }],
    });

    if (sppPort) {
        console.log('connected to a Bluetooth Serial Port Profile port', sppPort.getInfo());
        //print mac address of the connected device
        console.log(sppPort);
        await sppPort.open({ baudRate: 9600 });
        //read from the serial port
        const reader = sppPort.readable.getReader();
        while (true) {
            const { value, done } = await reader.read();
            //console.log(value);
            //print hex string of the received data
            var string = "";
            for (let i = 0; i < value.length; i++) {
                //fill the string with leading zero if needed
                string += (value[i] < 16 ? "0" : "") + value[i].toString(16);
            }
            console.log(string);
            if (done) {
                // Allow the serial port to be closed later.
                reader.releaseLock();
                break;
            }
            console.log(value);
            //if received data is 7 bytes long, disconnect
            if (value.length > 1) {
                reader.releaseLock();
                await sppPort.close();
                var modelID = string.substring(8, 14);
                console.log(modelID);
                switchViewFromModelID(modelID);
                break;
            }
        }
    }
    setTimeout(function(){
        window.location.reload();
    }, 3000);
}
async function scanNewDevicesFastpair() {
	const SPP_UUID = "aeac4a03-dff5-498f-843a-34487cf133eb";
	const FASTPAIR_UUID = "df21fe2c-2515-4fdb-8886-f12c4d67927c";
	forgetAllDevices();
	try {
		sppPort = await navigator.serial.requestPort({
			allowedBluetoothServiceClassIds: [SPP_UUID, FASTPAIR_UUID],
			filters: [{ bluetoothServiceClassId: FASTPAIR_UUID }],
		});
	}
	catch (error) {
		console.error('Connection failed', error);
		document.getElementById("scan_button-c").innerText = "Device not selected";
		setTimeout(function () {
			window.location.reload();
		}, 3000);
		return;
	}

	document.getElementById("scan_button-c").innerText = "Detecting model...";
	console.log('connected to a Bluetooth Serial Port Profile port, waiting for id data...', sppPort.getInfo());
	let modelID = null;
	try {
		modelID = await readFastpairModelID(sppPort);
	}
	catch (error) {
		console.error('Connection failed', error);
		document.getElementById("scan_button-c").innerText = "Connection failed";
		setTimeout(function () {
			window.location.reload();
		}, 3000);
		return;
	}

	const modelInfo = getModelFromFastpair(modelID);
	if (modelInfo) {
		switchViewFromModelID(modelInfo, modelID);
	}
	else {
		console.log("Model not detected, id: " + modelID);
		showModelPicker();
	}
}

// some firmwares (e.g. CMF Buds 2 Plus 1.0.1.54) never send the model ID
const FASTPAIR_ID_TIMEOUT_MS = 5000;

async function readFastpairModelID(port) {
	await port.open({ baudRate: 9600 });
	const reader = port.readable.getReader();
	const timeout = setTimeout(() => reader.cancel(), FASTPAIR_ID_TIMEOUT_MS);
	const received = [];
	try {
		while (true) {
			const { value, done } = await reader.read();
			if (done) {
				return null;
			}
			console.log("Received id data: " + fastpairHex(value));
			received.push(...value);
			const modelID = findFastpairModelID(received);
			if (modelID) {
				return modelID;
			}
		}
	}
	finally {
		clearTimeout(timeout);
		reader.releaseLock();
		await port.close();
	}
}

// message stream: [group][code][length BE16][data]; reads may split or merge messages
function findFastpairModelID(bytes) {
	let offset = 0;
	while (offset + 4 <= bytes.length) {
		const [group, code, lengthHigh, lengthLow] = bytes.slice(offset, offset + 4);
		const end = offset + 4 + ((lengthHigh << 8) | lengthLow);
		if (group === 0x03 && code === 0x01 && end === offset + 7 && end <= bytes.length) {
			return fastpairHex(bytes.slice(offset + 4, end)).toUpperCase();
		}
		offset = end;
	}
	return null;
}

function fastpairHex(bytes) {
	return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

function showModelPicker() {
	const picker = document.createElement("select");
	picker.id = "model_picker";
	picker.add(new Option("Model not detected - choose it", ""));
	for (const [id, model] of Object.entries(FASTPAIR_MODELS)) {
		const color = model.duoImg.split("_")[1];
		picker.add(new Option(`${model.name} - ${color} (${model.altBase || model.base})`, id));
	}
	picker.onchange = () => switchViewFromModelID(getModelFromFastpair(picker.value), picker.value);
	document.getElementById("scan_button").replaceWith(picker);
}