#include "VibeGameMode.h"
#include "VibeGameState.h"
#include "VibePlayerController.h"
#include "VibePlayerPawn.h"
AVibeGameMode::AVibeGameMode() {
	GameStateClass = AVibeGameState::StaticClass();
	PlayerControllerClass = AVibePlayerController::StaticClass();
	DefaultPawnClass = AVibePlayerPawn::StaticClass();
}
